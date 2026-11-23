using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FlashTicket.Application.DTOs.Payments;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.Services;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace FlashTicket.Infrastructure.Services;

public class PaymentService : IPaymentService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IConfiguration _configuration;
    private readonly IMapper _mapper;
    private readonly ILogger<PaymentService> _logger;

    public PaymentService(
        IUnitOfWork unitOfWork,
        IConfiguration configuration,
        IMapper mapper,
        ILogger<PaymentService> logger)
    {
        _unitOfWork = unitOfWork;
        _configuration = configuration;
        _mapper = mapper;
        _logger = logger;
    }

    public async Task<string> CreatePaymentUrlAsync(
        Guid orderId, 
        Guid userId, 
        string clientIpAddress, 
        CancellationToken cancellationToken = default)
    {
        var order = await _unitOfWork.Orders.GetByIdWithDetailsAsync(orderId, cancellationToken);
        if (order == null)
        {
            throw new NotFoundException("Order", orderId);
        }

        if (order.UserId != userId)
        {
            throw new ForbiddenException("Bạn không có quyền thực hiện thanh toán cho đơn hàng của người dùng khác.");
        }

        if (order.Status != OrderStatus.Pending)
        {
            throw new BadRequestException($"Đơn hàng hiện đang ở trạng thái '{order.Status}', không thể tiến hành thanh toán.");
        }

        var expireThreshold = order.CreatedAt.AddMinutes(15);
        if (DateTime.UtcNow > expireThreshold)
        {
            throw new BadRequestException("Thời hạn giữ vé 15 phút của đơn hàng đã kết thúc. Vui lòng đặt vé lại.");
        }

        var tmnCode = _configuration["VnPay:TmnCode"] 
            ?? throw new InvalidOperationException("VnPay:TmnCode chưa được cấu hình.");
        var hashSecret = _configuration["VnPay:HashSecret"] 
            ?? throw new InvalidOperationException("VnPay:HashSecret chưa được cấu hình.");
        var baseUrl = _configuration["VnPay:BaseUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
        var returnUrl = _configuration["VnPay:ReturnUrl"] ?? "http://localhost:3000/payment-result";

        var vnpay = new VnPayLibrary();

        // Múi giờ Việt Nam GMT+7 (Bắt buộc theo tài liệu kỹ thuật của VNPay)
        var vnNow = DateTime.UtcNow.AddHours(7);
        var vnExpire = vnNow.AddMinutes(15);

        vnpay.AddRequestData("vnp_Version", "2.1.0");
        vnpay.AddRequestData("vnp_Command", "pay");
        vnpay.AddRequestData("vnp_TmnCode", tmnCode);
        vnpay.AddRequestData("vnp_Amount", ((long)(order.TotalPrice * 100)).ToString());
        vnpay.AddRequestData("vnp_CreateDate", vnNow.ToString("yyyyMMddHHmmss"));
        vnpay.AddRequestData("vnp_CurrCode", "VND");
        vnpay.AddRequestData("vnp_IpAddr", string.IsNullOrWhiteSpace(clientIpAddress) ? "127.0.0.1" : clientIpAddress);
        vnpay.AddRequestData("vnp_Locale", "vn");
        vnpay.AddRequestData("vnp_OrderInfo", $"Thanh toan don hang FlashTicket #{order.Id.ToString()[..8]}");
        vnpay.AddRequestData("vnp_OrderType", "other");
        vnpay.AddRequestData("vnp_ReturnUrl", returnUrl);
        vnpay.AddRequestData("vnp_TxnRef", order.Id.ToString());
        vnpay.AddRequestData("vnp_ExpireDate", vnExpire.ToString("yyyyMMddHHmmss"));

        string paymentUrl = vnpay.CreateRequestUrl(baseUrl, hashSecret);
        _logger.LogInformation("Đã khởi tạo link thanh toán VNPay thành công cho đơn hàng #{OrderId}", order.Id);

        return paymentUrl;
    }

    public async Task<VnPayIpnResponse> ProcessVnPayIpnAsync(
        IDictionary<string, string> queryParams, 
        CancellationToken cancellationToken = default)
    {
        var hashSecret = _configuration["VnPay:HashSecret"] 
            ?? throw new InvalidOperationException("VnPay:HashSecret chưa được cấu hình.");
        var vnpay = new VnPayLibrary();

        foreach (var (key, value) in queryParams)
        {
            if (!string.IsNullOrEmpty(key) && key.StartsWith("vnp_"))
            {
                vnpay.AddResponseData(key, value.ToString());
            }
        }

        string vnp_SecureHash = queryParams["vnp_SecureHash"].ToString();
        string vnp_TxnRef = vnpay.GetResponseData("vnp_TxnRef");
        string vnp_ResponseCode = vnpay.GetResponseData("vnp_ResponseCode");
        string vnp_TransactionStatus = vnpay.GetResponseData("vnp_TransactionStatus");
        string vnp_TransactionNo = vnpay.GetResponseData("vnp_TransactionNo");
        string vnp_AmountStr = vnpay.GetResponseData("vnp_Amount");

        // BƯỚC 1: Xác thực chữ ký số HMAC-SHA512
        bool isValidSignature = vnpay.ValidateSignature(vnp_SecureHash, hashSecret);
        if (!isValidSignature)
        {
            _logger.LogWarning("VNPay IPN thất bại: Sai chữ ký số vnp_SecureHash cho TxnRef {TxnRef}", vnp_TxnRef);
            return new VnPayIpnResponse("97", "Invalid Checksum");
        }

        // BƯỚC 2: Kiểm tra sự tồn tại của đơn hàng
        if (!Guid.TryParse(vnp_TxnRef, out var orderId))
        {
            _logger.LogWarning("VNPay IPN: Không parse được Guid TxnRef {TxnRef}", vnp_TxnRef);
            return new VnPayIpnResponse("01", "Order Not Found");
        }

        var order = await _unitOfWork.Orders.GetByIdWithDetailsAsync(orderId, cancellationToken);
        if (order == null)
        {
            _logger.LogWarning("VNPay IPN: Không tìm thấy đơn hàng #{OrderId}", orderId);
            return new VnPayIpnResponse("01", "Order Not Found");
        }

        // BƯỚC 3: Kiểm tra tính đúng đắn của số tiền
        if (!long.TryParse(vnp_AmountStr, out var vnpAmount) || vnpAmount / 100 != (long)order.TotalPrice)
        {
            _logger.LogWarning("VNPay IPN: Lệch số tiền đơn hàng #{OrderId}. DB: {DbPrice}, VNPay: {VnpAmount}", 
                orderId, order.TotalPrice, vnpAmount / 100);
            return new VnPayIpnResponse("04", "Invalid Amount");
        }

        // BƯỚC 4: Kiểm tra tính lũy đẳng (Idempotency - Tránh xử lý lặp khi VNPay retry IPN)
        if (order.Status == OrderStatus.Paid)
        {
            _logger.LogInformation("VNPay IPN: Đơn hàng #{OrderId} đã được xác nhận Paid trước đó (Idempotent response).", orderId);
            return new VnPayIpnResponse("02", "Order already confirmed");
        }

        // BƯỚC 5: Mở Transaction chốt đơn thành công và tự động sinh vé điện tử
        if (vnp_ResponseCode == "00" && vnp_TransactionStatus == "00")
        {
            await _unitOfWork.BeginTransactionAsync(cancellationToken);

            try
            {
                // Cập nhật trạng thái Order sang Paid và lưu mã giao dịch cổng thanh toán
                order.CompletePayment(vnp_TransactionNo);
                _unitOfWork.Orders.Update(order);

                // Tự động sinh danh sách vé điện tử (IssuedTicket) kèm mã QR duy nhất cho từng suất vé
                foreach (var detail in order.OrderDetails)
                {
                    string eventCode = "FT";
                    if (detail.Ticket?.Event?.Title != null)
                    {
                        var letters = detail.Ticket.Event.Title
                            .Where(char.IsLetterOrDigit)
                            .Take(4)
                            .ToArray();
                        if (letters.Length > 0)
                        {
                            eventCode = new string(letters).ToUpper();
                        }
                    }

                    for (int i = 0; i < detail.Quantity; i++)
                    {
                        string randomSuffix = Guid.NewGuid().ToString("N")[..8].ToUpper();
                        string ticketCode = $"FT-{eventCode}-{randomSuffix}";

                        var issuedTicket = new IssuedTicket
                        {
                            Id = Guid.NewGuid(),
                            OrderId = order.Id,
                            OrderDetailId = detail.Id,
                            TicketTypeId = detail.TicketId,
                            UserId = order.UserId,
                            TicketCode = ticketCode,
                            IsUsed = false,
                            IssuedAt = DateTime.UtcNow
                        };

                        await _unitOfWork.IssuedTickets.AddAsync(issuedTicket, cancellationToken);
                    }
                }

                await _unitOfWork.SaveChangesAsync(cancellationToken);
                await _unitOfWork.CommitTransactionAsync(cancellationToken);

                _logger.LogInformation("VNPay IPN: Xác nhận thanh toán thành công và sinh vé điện tử cho đơn #{OrderId}", order.Id);
                return new VnPayIpnResponse("00", "Confirm Success");
            }
            catch (Exception ex)
            {
                await _unitOfWork.RollbackTransactionAsync(cancellationToken);
                _logger.LogError(ex, "Lỗi khi xử lý lưu giao dịch thành công cho đơn #{OrderId}", order.Id);
                return new VnPayIpnResponse("99", "Unknown Error");
            }
        }
        else
        {
            _logger.LogWarning("VNPay IPN: Giao dịch không thành công cho đơn #{OrderId}. ResponseCode: {Code}", order.Id, vnp_ResponseCode);
            return new VnPayIpnResponse("00", "Payment Failed or Cancelled");
        }
    }

    public async Task<List<IssuedTicketResponse>> GetIssuedTicketsByOrderIdAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancellationToken cancellationToken = default)
    {
        var order = await _unitOfWork.Orders.GetByIdAsync(orderId, cancellationToken);
        if (order == null)
        {
            throw new NotFoundException("Order", orderId);
        }

        if (!isAdmin && order.UserId != userId)
        {
            throw new ForbiddenException("Bạn không có quyền truy cập vé điện tử của người dùng khác.");
        }

        var tickets = await _unitOfWork.IssuedTickets.GetByOrderIdAsync(orderId, cancellationToken);
        return _mapper.Map<List<IssuedTicketResponse>>(tickets);
    }
}
