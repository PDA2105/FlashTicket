using System;
using System.Collections.Generic;
using System.Net;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using FlashTicket.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace FlashTicket.UnitTests.Services;

public class PaymentServiceTests
{
    private const string TestHashSecret = "VNPAY_TEST_HMAC_SHA512_SECRET_KEY_2026";
    private const string TestTmnCode = "FLASHTKT";

    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
    private readonly Mock<IOrderRepository> _orderRepositoryMock = new();
    private readonly Mock<IIssuedTicketRepository> _issuedTicketRepositoryMock = new();
    private readonly Mock<IMapper> _mapperMock = new();
    private readonly Mock<ILogger<PaymentService>> _loggerMock = new();
    private readonly Mock<IConfiguration> _configurationMock = new();
    private readonly PaymentService _sut;

    public PaymentServiceTests()
    {
        _unitOfWorkMock.SetupGet(x => x.Orders).Returns(_orderRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.IssuedTickets).Returns(_issuedTicketRepositoryMock.Object);

        _configurationMock.SetupGet(x => x["VnPay:TmnCode"]).Returns(TestTmnCode);
        _configurationMock.SetupGet(x => x["VnPay:HashSecret"]).Returns(TestHashSecret);
        _configurationMock.SetupGet(x => x["VnPay:BaseUrl"]).Returns("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html");
        _configurationMock.SetupGet(x => x["VnPay:ReturnUrl"]).Returns("https://flashticket.online/payment-result");

        _sut = new PaymentService(
            _unitOfWorkMock.Object,
            _configurationMock.Object,
            _mapperMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task ProcessVnPayIpnAsync_WithForgedHmacSignature_ShouldReturnCode97AndLeaveOrderPending()
    {
        // Arrange
        var orderId = Guid.NewGuid();
        var queryParams = BuildSignedVnPayIpnParams(orderId, amountVnd: 1_000_000m, responseCode: "00", transactionNo: "14559901");
        queryParams["vnp_SecureHash"] = "000000000000000000000000000000000000000000000000000000000000dead";

        // Act
        var response = await _sut.ProcessVnPayIpnAsync(queryParams, CancellationToken.None);

        // Assert
        Assert.Equal("97", response.RspCode);
        Assert.Equal("Invalid Checksum", response.Message);
        _orderRepositoryMock.Verify(x => x.GetByIdWithDetailsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ProcessVnPayIpnAsync_WithMismatchedAmount_ShouldReturnCode04InvalidAmount()
    {
        // Arrange
        var orderId = Guid.NewGuid();
        var order = new Order
        {
            Id = orderId,
            UserId = Guid.NewGuid(),
            TotalPrice = 2_000_000m
        };

        _orderRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(orderId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(order);

        var queryParams = BuildSignedVnPayIpnParams(orderId, amountVnd: 500_000m, responseCode: "00", transactionNo: "14559902");

        // Act
        var response = await _sut.ProcessVnPayIpnAsync(queryParams, CancellationToken.None);

        // Assert
        Assert.Equal("04", response.RspCode);
        Assert.Equal("Invalid Amount", response.Message);
        Assert.Equal(OrderStatus.Pending, order.Status);
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ProcessVnPayIpnAsync_WithValidSignatureAndSuccessCode_ShouldMarkOrderPaidAndIssueTickets()
    {
        // Arrange
        var orderId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();
        var order = new Order
        {
            Id = orderId,
            UserId = userId,
            TotalPrice = 3_000_000m,
            OrderDetails = new List<OrderDetail>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    OrderId = orderId,
                    TicketId = ticketId,
                    Price = 1_500_000m,
                    Quantity = 2,
                    Ticket = new Ticket
                    {
                        Id = ticketId,
                        Event = new Event { Title = "Sơn Tùng Concert" }
                    }
                }
            }
        };

        _orderRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(orderId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(order);

        var queryParams = BuildSignedVnPayIpnParams(orderId, amountVnd: 3_000_000m, responseCode: "00", transactionNo: "VNP998877");

        // Act
        var response = await _sut.ProcessVnPayIpnAsync(queryParams, CancellationToken.None);

        // Assert
        Assert.Equal("00", response.RspCode);
        Assert.Equal("Confirm Success", response.Message);
        Assert.Equal(OrderStatus.Paid, order.Status);
        Assert.Equal("VNP998877", order.PaymentTransactionId);

        _issuedTicketRepositoryMock.Verify(
            x => x.AddAsync(It.IsAny<IssuedTicket>(), It.IsAny<CancellationToken>()),
            Times.Exactly(2));
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ProcessVnPayIpnAsync_WhenWebhookRetriedOnPaidOrder_ShouldBeIdempotentAndReturnCode02WithoutDuplicateTickets()
    {
        // Arrange
        var orderId = Guid.NewGuid();
        var order = new Order
        {
            Id = orderId,
            UserId = Guid.NewGuid(),
            TotalPrice = 1_500_000m
        };
        order.CompletePayment("VNP_FIRST_CALL");

        _orderRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(orderId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(order);

        var queryParams = BuildSignedVnPayIpnParams(orderId, amountVnd: 1_500_000m, responseCode: "00", transactionNo: "VNP_FIRST_CALL");

        // Act
        var secondAttemptResponse = await _sut.ProcessVnPayIpnAsync(queryParams, CancellationToken.None);
        var thirdAttemptResponse = await _sut.ProcessVnPayIpnAsync(queryParams, CancellationToken.None);

        // Assert
        Assert.Equal("02", secondAttemptResponse.RspCode);
        Assert.Equal("Order already confirmed", secondAttemptResponse.Message);
        Assert.Equal("02", thirdAttemptResponse.RspCode);

        _issuedTicketRepositoryMock.Verify(
            x => x.AddAsync(It.IsAny<IssuedTicket>(), It.IsAny<CancellationToken>()),
            Times.Never);
        _unitOfWorkMock.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreatePaymentUrlAsync_WhenOrderBelongsToAnotherUser_ShouldThrowForbiddenException()
    {
        // Arrange
        var orderId = Guid.NewGuid();
        var ownerId = Guid.NewGuid();
        var attackerId = Guid.NewGuid();
        var order = new Order
        {
            Id = orderId,
            UserId = ownerId,
            TotalPrice = 500_000m,
            CreatedAt = DateTime.UtcNow
        };

        _orderRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(orderId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(order);

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            _sut.CreatePaymentUrlAsync(orderId, attackerId, "127.0.0.1", CancellationToken.None));
    }

    private static IDictionary<string, string> BuildSignedVnPayIpnParams(
        Guid orderId,
        decimal amountVnd,
        string responseCode,
        string transactionNo)
    {
        var sorted = new SortedList<string, string>(new VnPayCompare())
        {
            ["vnp_Amount"] = ((long)(amountVnd * 100)).ToString(),
            ["vnp_BankCode"] = "NCB",
            ["vnp_Command"] = "pay",
            ["vnp_CurrCode"] = "VND",
            ["vnp_OrderInfo"] = $"Thanh toan don hang FlashTicket #{orderId.ToString()[..8]}",
            ["vnp_PayDate"] = DateTime.UtcNow.AddHours(7).ToString("yyyyMMddHHmmss"),
            ["vnp_ResponseCode"] = responseCode,
            ["vnp_TmnCode"] = TestTmnCode,
            ["vnp_TransactionNo"] = transactionNo,
            ["vnp_TransactionStatus"] = responseCode,
            ["vnp_TxnRef"] = orderId.ToString(),
            ["vnp_Version"] = "2.1.0"
        };

        var rawParts = new List<string>();
        foreach (var (k, v) in sorted)
        {
            rawParts.Add($"{WebUtility.UrlEncode(k)}={WebUtility.UrlEncode(v)}");
        }

        var rawData = string.Join("&", rawParts);
        var signature = VnPayLibrary.HmacSha512(TestHashSecret, rawData);

        var result = new Dictionary<string, string>(sorted)
        {
            ["vnp_SecureHash"] = signature
        };
        return result;
    }
}
