using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Resale;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.Services;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace FlashTicket.UnitTests.Services;

public class ResaleTicketServiceTests
{
    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
    private readonly Mock<ITicketItemRepository> _ticketItemRepositoryMock = new();
    private readonly Mock<ITicketResaleRepository> _ticketResaleRepositoryMock = new();
    private readonly Mock<ITicketTransferHistoryRepository> _transferHistoryRepositoryMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IDistributedLockService> _lockServiceMock = new();
    private readonly Mock<ILogger<ResaleTicketService>> _loggerMock = new();

    private readonly ResaleTicketService _sut;

    public ResaleTicketServiceTests()
    {
        _unitOfWorkMock.SetupGet(x => x.TicketItems).Returns(_ticketItemRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.TicketResales).Returns(_ticketResaleRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.TicketTransferHistories).Returns(_transferHistoryRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.Users).Returns(_userRepositoryMock.Object);

        _sut = new ResaleTicketService(
            _unitOfWorkMock.Object,
            _lockServiceMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task CreateListingAsync_WhenResalePriceExceeds120PercentCap_ShouldThrowBadRequestException()
    {
        // Arrange
        var sellerId = Guid.NewGuid();
        var ticket = new Ticket { Id = Guid.NewGuid(), Price = 1_000_000m, TicketType = "VIP" };
        var ticketItem = new TicketItem(Guid.NewGuid(), ticket.Id, sellerId) { Ticket = ticket };

        _ticketItemRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(ticketItem.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ticketItem);

        var request = new CreateResaleListingRequest(ticketItem.Id, ResalePrice: 1_250_000m, Note: "Bán gấp");

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.CreateListingAsync(sellerId, request, CancellationToken.None));

        Assert.False(ticketItem.IsListedForResale);
        _ticketResaleRepositoryMock.Verify(x => x.AddAsync(It.IsAny<TicketResaleListing>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateListingAsync_WhenMaxTransferLimitReached_ShouldThrowBadRequestException()
    {
        // Arrange
        var originalOwner = Guid.NewGuid();
        var secondOwner = Guid.NewGuid();
        var thirdOwner = Guid.NewGuid();
        var ticket = new Ticket { Id = Guid.NewGuid(), Price = 1_000_000m };
        var ticketItem = new TicketItem(Guid.NewGuid(), ticket.Id, originalOwner, maxAllowedTransfers: 2) { Ticket = ticket };

        ticketItem.TransferTo(secondOwner);
        ticketItem.TransferTo(thirdOwner);

        _ticketItemRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(ticketItem.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ticketItem);

        var request = new CreateResaleListingRequest(ticketItem.Id, ResalePrice: 900_000m, Note: null);

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.CreateListingAsync(thirdOwner, request, CancellationToken.None));
    }

    [Fact]
    public async Task PurchaseResaleTicketAsync_WhenValid_ShouldTransferOwnershipRotateQrCodeAndCommit()
    {
        // Arrange
        var sellerId = Guid.NewGuid();
        var buyerId = Guid.NewGuid();
        var eventItem = new Event { Id = Guid.NewGuid(), Title = "Rock Fest 2026" };
        var ticket = new Ticket { Id = Guid.NewGuid(), EventId = eventItem.Id, Event = eventItem, Price = 1_000_000m, TicketType = "GA" };
        var ticketItem = new TicketItem(Guid.NewGuid(), ticket.Id, sellerId) { Ticket = ticket };
        var originalQrToken = ticketItem.QrCodeToken;
        ticketItem.MarkAsListedForResale();

        var listing = new TicketResaleListing(ticketItem.Id, sellerId, 1_000_000m, 1_100_000m, "Pass lại đúng luật")
        {
            TicketItem = ticketItem
        };

        _lockServiceMock
            .Setup(x => x.AcquireLockAsync(
                $"lock:resale:{listing.Id}",
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync("resale-lock-token");

        _ticketResaleRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(listing.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(listing);

        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(buyerId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new User { Id = buyerId, Name = "Người Mua" });

        // Act
        var response = await _sut.PurchaseResaleTicketAsync(buyerId, listing.Id, CancellationToken.None);

        // Assert
        Assert.True(response.Success);
        Assert.Equal(buyerId, ticketItem.UserId);
        Assert.NotEqual(originalQrToken, ticketItem.QrCodeToken);
        Assert.Equal(ticketItem.QrCodeToken, response.NewQrCodeToken);
        Assert.Equal(1, ticketItem.TransferCount);
        Assert.False(ticketItem.IsListedForResale);
        Assert.Equal(ResaleListingStatus.Sold, listing.Status);
        Assert.Equal(buyerId, listing.BuyerId);

        _transferHistoryRepositoryMock.Verify(
            x => x.AddAsync(It.Is<TicketTransferHistory>(h =>
                h.FromUserId == sellerId &&
                h.ToUserId == buyerId &&
                h.OldQrCodeToken == originalQrToken &&
                h.NewQrCodeToken == ticketItem.QrCodeToken),
            It.IsAny<CancellationToken>()),
            Times.Once);
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        _lockServiceMock.Verify(x => x.ReleaseLockAsync($"lock:resale:{listing.Id}", "resale-lock-token"), Times.Once);
    }

    [Fact]
    public async Task PurchaseResaleTicketAsync_WhenSellerAttemptsSelfPurchase_ShouldThrowBadRequestAndRollback()
    {
        // Arrange
        var sellerId = Guid.NewGuid();
        var ticketItem = new TicketItem(Guid.NewGuid(), Guid.NewGuid(), sellerId);
        ticketItem.MarkAsListedForResale();
        var listing = new TicketResaleListing(ticketItem.Id, sellerId, 1_000_000m, 950_000m)
        {
            TicketItem = ticketItem
        };

        _lockServiceMock
            .Setup(x => x.AcquireLockAsync(
                $"lock:resale:{listing.Id}",
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync("resale-lock-token");

        _ticketResaleRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(listing.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(listing);

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.PurchaseResaleTicketAsync(sellerId, listing.Id, CancellationToken.None));

        _unitOfWorkMock.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        _lockServiceMock.Verify(x => x.ReleaseLockAsync($"lock:resale:{listing.Id}", "resale-lock-token"), Times.Once);
    }
}
