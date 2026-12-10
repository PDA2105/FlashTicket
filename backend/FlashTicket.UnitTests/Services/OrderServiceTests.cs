using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.Services;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace FlashTicket.UnitTests.Services;

public class OrderServiceTests
{
    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<ITicketRepository> _ticketRepositoryMock = new();
    private readonly Mock<IOrderRepository> _orderRepositoryMock = new();
    private readonly Mock<ITicketItemRepository> _ticketItemRepositoryMock = new();
    private readonly Mock<IMapper> _mapperMock = new();
    private readonly Mock<ILogger<OrderService>> _loggerMock = new();
    private readonly Mock<IDistributedLockService> _lockServiceMock = new();
    private readonly Mock<ITicketNotificationService> _notificationServiceMock = new();

    private readonly OrderService _sut;

    public OrderServiceTests()
    {
        _unitOfWorkMock.SetupGet(x => x.Users).Returns(_userRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.Tickets).Returns(_ticketRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.Orders).Returns(_orderRepositoryMock.Object);
        _unitOfWorkMock.SetupGet(x => x.TicketItems).Returns(_ticketItemRepositoryMock.Object);

        _sut = new OrderService(
            _unitOfWorkMock.Object,
            _mapperMock.Object,
            _loggerMock.Object,
            _lockServiceMock.Object,
            _notificationServiceMock.Object);
    }

    [Fact]
    public async Task CreateOrderAsync_WithSufficientStock_ShouldDeductInventoryCommitAndReleaseLock()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var eventId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();
        var user = new User { Id = userId, Name = "Nguyễn Văn A", Email = "a@flashticket.online" };
        var ticket = new Ticket
        {
            Id = ticketId,
            EventId = eventId,
            TicketType = "VIP",
            Price = 1_500_000m,
            TotalQuantity = 10,
            AvailableQuantity = 5
        };

        var request = new CreateOrderRequest
        {
            Items = new List<OrderItemRequest>
            {
                new() { TicketTypeId = ticketId, Quantity = 2 }
            }
        };

        _lockServiceMock
            .Setup(x => x.AcquireLockAsync(
                $"lock:ticket:{ticketId}",
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync("lock-token-001");

        _userRepositoryMock
            .Setup(x => x.FindAsync(It.IsAny<Expression<Func<User, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<User> { user });

        _ticketRepositoryMock
            .Setup(x => x.GetByIdWithLockAsync(ticketId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ticket);

        _mapperMock
            .Setup(x => x.Map<OrderResponse>(It.IsAny<Order>()))
            .Returns((Order o) => new OrderResponse
            {
                OrderId = o.Id,
                UserId = o.UserId,
                TotalPrice = o.TotalPrice,
                Status = o.Status
            });

        // Act
        var response = await _sut.CreateOrderAsync(userId, request, CancellationToken.None);

        // Assert
        Assert.Equal(3, ticket.AvailableQuantity);
        Assert.Equal(3_000_000m, response.TotalPrice);
        Assert.Equal(OrderStatus.Pending, response.Status);
        Assert.Equal("Nguyễn Văn A", response.UserName);

        _ticketItemRepositoryMock.Verify(x => x.AddAsync(It.IsAny<TicketItem>(), It.IsAny<CancellationToken>()), Times.Exactly(2));
        _orderRepositoryMock.Verify(x => x.AddAsync(It.IsAny<Order>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        _notificationServiceMock.Verify(x => x.NotifyStockUpdatedAsync(eventId, ticketId, 3), Times.Once);
        _lockServiceMock.Verify(x => x.ReleaseLockAsync($"lock:ticket:{ticketId}", "lock-token-001"), Times.Once);
    }

    [Fact]
    public async Task CreateOrderAsync_WhenRequestedQuantityExceedsAvailableStock_ShouldThrowBadRequestAndPreventOverselling()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();
        var user = new User { Id = userId, Name = "Khách Săn Vé", Email = "hunter@flashticket.online" };
        var ticket = new Ticket
        {
            Id = ticketId,
            EventId = Guid.NewGuid(),
            TicketType = "GA Early Bird",
            Price = 500_000m,
            TotalQuantity = 10,
            AvailableQuantity = 2
        };

        var request = new CreateOrderRequest
        {
            Items = new List<OrderItemRequest>
            {
                new() { TicketTypeId = ticketId, Quantity = 3 }
            }
        };

        _lockServiceMock
            .Setup(x => x.AcquireLockAsync(
                $"lock:ticket:{ticketId}",
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync("lock-token-002");

        _userRepositoryMock
            .Setup(x => x.FindAsync(It.IsAny<Expression<Func<User, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<User> { user });

        _ticketRepositoryMock
            .Setup(x => x.GetByIdWithLockAsync(ticketId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ticket);

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateOrderAsync(userId, request, CancellationToken.None));

        Assert.Equal(2, ticket.AvailableQuantity);
        _orderRepositoryMock.Verify(x => x.AddAsync(It.IsAny<Order>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        _lockServiceMock.Verify(x => x.ReleaseLockAsync($"lock:ticket:{ticketId}", "lock-token-002"), Times.Once);
    }

    [Fact]
    public async Task CreateOrderAsync_WhenDistributedLockTimesOut_ShouldThrowBadRequestWithoutOpeningDbTransaction()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();
        var request = new CreateOrderRequest
        {
            Items = new List<OrderItemRequest>
            {
                new() { TicketTypeId = ticketId, Quantity = 1 }
            }
        };

        _lockServiceMock
            .Setup(x => x.AcquireLockAsync(
                $"lock:ticket:{ticketId}",
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((string?)null);

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateOrderAsync(userId, request, CancellationToken.None));

        _unitOfWorkMock.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        _ticketRepositoryMock.Verify(x => x.GetByIdWithLockAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateOrderAsync_WithMultipleTicketTypes_ShouldAcquireLocksInAscendingOrderToPreventDeadlock()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var smallerId = Guid.Parse("00000000-0000-0000-0000-000000000001");
        var largerId = Guid.Parse("ffffffff-ffff-ffff-ffff-ffffffffffff");
        var acquiredOrder = new List<string>();

        var request = new CreateOrderRequest
        {
            Items = new List<OrderItemRequest>
            {
                new() { TicketTypeId = largerId, Quantity = 1 },
                new() { TicketTypeId = smallerId, Quantity = 1 }
            }
        };

        _lockServiceMock
            .Setup(x => x.AcquireLockAsync(
                It.IsAny<string>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<TimeSpan>(),
                It.IsAny<CancellationToken>()))
            .Callback<string, TimeSpan, TimeSpan, TimeSpan, CancellationToken>((key, _, _, _, _) => acquiredOrder.Add(key))
            .ReturnsAsync("lock-val");

        _userRepositoryMock
            .Setup(x => x.FindAsync(It.IsAny<Expression<Func<User, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<User> { new() { Id = userId, Name = "Test" } });

        _ticketRepositoryMock
            .Setup(x => x.GetByIdWithLockAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid id, CancellationToken _) => new Ticket { Id = id, AvailableQuantity = 10, Price = 100_000m });

        _mapperMock
            .Setup(x => x.Map<OrderResponse>(It.IsAny<Order>()))
            .Returns(new OrderResponse());

        // Act
        await _sut.CreateOrderAsync(userId, request, CancellationToken.None);

        // Assert
        Assert.Equal(2, acquiredOrder.Count);
        Assert.Equal($"lock:ticket:{smallerId}", acquiredOrder[0]);
        Assert.Equal($"lock:ticket:{largerId}", acquiredOrder[1]);
    }

    [Fact]
    public async Task CancelOrderAsync_Within72HoursBeforeEventStart_ShouldThrowBadRequestException()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var orderId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();
        var upcomingEvent = new Event
        {
            Id = Guid.NewGuid(),
            Title = "Concert Sắp Diễn Ra",
            StartTime = DateTime.UtcNow.AddHours(48)
        };
        var ticket = new Ticket { Id = ticketId, Event = upcomingEvent, AvailableQuantity = 10 };
        var order = new Order
        {
            Id = orderId,
            UserId = userId,
            OrderDetails = new List<OrderDetail>
            {
                new() { TicketId = ticketId, Quantity = 2, Ticket = ticket }
            }
        };

        _orderRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(orderId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(order);

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.CancelOrderAsync(orderId, userId, isAdmin: false, new CancelOrderRequest { Reason = "Bận đột xuất" }));

        _unitOfWorkMock.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CancelOrderAsync_Before72HoursCutoff_ShouldRestoreAvailableStockAndCommit()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var orderId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();
        var futureEvent = new Event
        {
            Id = Guid.NewGuid(),
            Title = "Concert Tháng Sau",
            StartTime = DateTime.UtcNow.AddDays(10)
        };
        var ticket = new Ticket { Id = ticketId, EventId = futureEvent.Id, Event = futureEvent, AvailableQuantity = 5 };
        var order = new Order
        {
            Id = orderId,
            UserId = userId,
            OrderDetails = new List<OrderDetail>
            {
                new() { TicketId = ticketId, Quantity = 2, Ticket = ticket }
            }
        };

        _orderRepositoryMock
            .Setup(x => x.GetByIdWithDetailsAsync(orderId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(order);

        _ticketRepositoryMock
            .Setup(x => x.GetByIdWithLockAsync(ticketId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(ticket);

        _mapperMock
            .Setup(x => x.Map<OrderResponse>(order))
            .Returns(new OrderResponse { OrderId = orderId, Status = OrderStatus.Cancelled });

        // Act
        var result = await _sut.CancelOrderAsync(orderId, userId, isAdmin: false, new CancelOrderRequest { Reason = "Đổi lịch công tác" });

        // Assert
        Assert.Equal(7, ticket.AvailableQuantity);
        Assert.Equal(OrderStatus.Cancelled, order.Status);
        Assert.Equal(OrderStatus.Cancelled, result.Status);
        _unitOfWorkMock.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
