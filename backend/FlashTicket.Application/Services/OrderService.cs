using AutoMapper;
using FlashTicket.Application.Common.Extensions;
using FlashTicket.Application.Common.Models;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly ILogger<OrderService> _logger;
    private readonly IDistributedLockService _distributedLockService;
    private readonly ITicketNotificationService _ticketNotificationService;

    // Whitelist Map an toàn cho Order Query
    private static readonly Dictionary<string, Expression<Func<Order, object>>> OrderColumnMap = new(StringComparer.OrdinalIgnoreCase)
    {
        { "totalprice", o => o.TotalPrice },
        { "status", o => o.Status },
        { "createdat", o => o.CreatedAt }
    };

    public OrderService(
        IUnitOfWork unitOfWork, 
        IMapper mapper, 
        ILogger<OrderService> logger,
        IDistributedLockService distributedLockService,
        ITicketNotificationService ticketNotificationService)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _logger = logger;
        _distributedLockService = distributedLockService;
        _ticketNotificationService = ticketNotificationService;
    }

    public async Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default)
    {
        if (request.Items == null || !request.Items.Any())
        {
            throw new BadRequestException("Đơn hàng phải chứa ít nhất 1 mặt hàng.");
        }

        // Sắp xếp các item theo TicketTypeId tăng dần để ngăn ngừa Deadlock khi khóa tài nguyên
        var sortedItems = request.Items.OrderBy(i => i.TicketTypeId).ToList();

        // Danh sách lưu trữ các lock đã giành được kèm theo giá trị bí mật để giải phóng ở finally
        var acquiredLocks = new List<(string Key, string LockValue)>();

        try
        {
            // 1. IN-MEMORY GATEKEEPER: Xin cấp khóa phân tán trên Redis trước khi chạm vào Database
            foreach (var item in sortedItems)
            {
                string lockKey = $"lock:ticket:{item.TicketTypeId}";

                // Cấu hình: Khóa tự bốc hơi sau 7 giây, tối đa kiên nhẫn chờ 3 giây, thử lại mỗi 50ms
                var lockValue = await _distributedLockService.AcquireLockAsync(
                    key: lockKey,
                    expiry: TimeSpan.FromSeconds(7),
                    waitTime: TimeSpan.FromSeconds(3),
                    retryDelay: TimeSpan.FromMilliseconds(50),
                    cancellationToken: cancellationToken);

                if (lockValue == null)
                {
                    _logger.LogWarning("Tranh chấp cao độ: Không thể lấy được Lock cho hạng vé {TicketTypeId} của User {UserId}", item.TicketTypeId, userId);
                    throw new BadRequestException("Hệ thống đang xử lý lượng lớn giao dịch cho hạng vé này, vui lòng thử lại sau vài giây!");
                }

                acquiredLocks.Add((lockKey, lockValue));
            }

            // 2. Bắt đầu Explicit Database Transaction qua Unit of Work sau khi đã có toàn bộ lock Redis
            await _unitOfWork.BeginTransactionAsync(cancellationToken);

            try
            {
                // Kiểm tra sự tồn tại của User
                var users = await _unitOfWork.Users.FindAsync(u => u.Id == userId, cancellationToken);
                var user = users.FirstOrDefault();
                if (user == null)
                {
                    throw new NotFoundException("User", userId);
                }

                decimal totalOrderPrice = 0;
                var orderDetails = new List<OrderDetail>();
                var updatedStockList = new List<(Guid EventId, Guid TicketTypeId, int NewQuantity)>();
                var order = new Order
                {
                    Id = Guid.NewGuid(),
                    UserId = userId,
                    CreatedAt = DateTime.UtcNow
                };

                foreach (var item in sortedItems)
                {
                    if (item.Quantity <= 0)
                    {
                        throw new BadRequestException("Số lượng đặt mua phải lớn hơn 0.");
                    }

                    // 1. Fetch dữ liệu thực tế từ DB và áp dụng Pessimistic Lock (UPDLOCK, ROWLOCK) - Defense in Depth
                    var ticket = await _unitOfWork.Tickets.GetByIdWithLockAsync(item.TicketTypeId, cancellationToken);
                    if (ticket == null)
                    {
                        throw new NotFoundException("TicketType", item.TicketTypeId);
                    }

                    // 2. Kiểm tra số lượng tồn kho (AvailableQuantity) sau khi đã sở hữu Lock
                    if (ticket.AvailableQuantity < item.Quantity)
                    {
                        throw new BadRequestException($"Loại vé '{ticket.TicketType}' không đủ số lượng tồn kho. Hiện còn: {ticket.AvailableQuantity} vé.");
                    }

                    // 3. Trừ số lượng tồn kho thực tế của Vé
                    ticket.AvailableQuantity -= item.Quantity;
                    _unitOfWork.Tickets.Update(ticket);
                    updatedStockList.Add((ticket.EventId, ticket.Id, ticket.AvailableQuantity));

                    // 4. Tạo chi tiết đơn hàng lưu thông tin snapshot tại thời điểm mua
                    var detail = new OrderDetail
                    {
                        Id = Guid.NewGuid(),
                        OrderId = order.Id,
                        TicketId = ticket.Id,
                        Price = ticket.Price, // Lấy giá từ DB
                        Quantity = item.Quantity,
                        Ticket = ticket
                    };

                    // Cộng dồn tổng giá trị đơn hàng
                    totalOrderPrice += detail.Price * detail.Quantity;
                    orderDetails.Add(detail);

                    // 5. Tự động sinh ra N chiếc vé cá thể (TicketItem) mang mã QR riêng biệt cho từng vé
                    for (int i = 0; i < item.Quantity; i++)
                    {
                        var ticketItem = new TicketItem(order.Id, ticket.Id, userId);
                        await _unitOfWork.TicketItems.AddAsync(ticketItem, cancellationToken);
                    }
                }

                // 5. Gán tổng tiền và danh sách chi tiết vào Order
                order.TotalPrice = totalOrderPrice;
                order.OrderDetails = orderDetails;

                // 6. Lưu thông tin Order vào Database
                await _unitOfWork.Orders.AddAsync(order, cancellationToken);
                
                // Lưu và Commit Transaction
                await _unitOfWork.CommitTransactionAsync(cancellationToken);

                // 7. Bắn sự kiện thời gian thực thông báo tồn kho mới sau khi DB Transaction commit thành công
                foreach (var update in updatedStockList)
                {
                    _ = _ticketNotificationService.NotifyStockUpdatedAsync(update.EventId, update.TicketTypeId, update.NewQuantity);
                }

                // Mapper trả về Response
                var response = _mapper.Map<OrderResponse>(order);
                response.UserName = user.Name;
                return response;
            }
            catch (DbUpdateConcurrencyException)
            {
                // Bắt ngoại lệ xung đột Optimistic Concurrency nếu có request khác can thiệp trước khi commit
                await _unitOfWork.RollbackTransactionAsync(cancellationToken);
                throw new BadRequestException("Vé đang có người khác thao tác thanh toán hoặc đã hết số lượng. Vui lòng thử lại!");
            }
            catch (Exception)
            {
                // Bất kỳ lỗi gì khác xảy ra, lập tức Rollback toàn bộ
                await _unitOfWork.RollbackTransactionAsync(cancellationToken);
                throw; // Re-throw Exception để Middleware bắt và bóc tách lỗi
            }
        }
        finally
        {
            // 3. BẮT BUỘC GIẢI PHÓNG TOÀN BỘ KHÓA ĐÃ LẤY TRONG KHỐI FINALLY
            foreach (var (key, lockValue) in acquiredLocks)
            {
                await _distributedLockService.ReleaseLockAsync(key, lockValue);
            }
        }
    }

    public async Task<OrderResponse> GetOrderByIdAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancellationToken cancellationToken = default)
    {
        var order = await _unitOfWork.Orders.GetByIdWithDetailsAsync(orderId, cancellationToken);
        if (order == null)
        {
            throw new NotFoundException("Order", orderId);
        }

        if (!isAdmin && order.UserId != userId)
        {
            throw new ForbiddenException("Bạn không có quyền truy cập đơn hàng của người dùng khác.");
        }

        var response = _mapper.Map<OrderResponse>(order);
        if (order.User != null)
        {
            response.UserName = order.User.Name;
        }
        return response;
    }

    public async Task<OrderResponse> CancelOrderAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancelOrderRequest request, 
        CancellationToken cancellationToken = default)
    {
        // 1. Lấy thông tin Order kèm OrderDetails, Ticket và Event từ Database
        var order = await _unitOfWork.Orders.GetByIdWithDetailsAsync(orderId, cancellationToken);
        if (order == null)
        {
            throw new NotFoundException("Order", orderId);
        }

        // 2. Kiểm tra quyền sở hữu (Customer chỉ hủy được đơn của mình; Admin hủy được mọi đơn)
        if (!isAdmin && order.UserId != userId)
        {
            throw new ForbiddenException("Bạn không có quyền hủy đơn hàng của người dùng khác.");
        }

        // 3. Kiểm tra quy tắc Cut-off 3 Ngày (72 giờ) trước thời điểm diễn ra sự kiện
        var eventItem = order.OrderDetails.FirstOrDefault()?.Ticket?.Event;
        if (eventItem != null)
        {
            var deadlineToCancel = eventItem.StartTime.AddDays(-3);
            if (DateTime.UtcNow >= deadlineToCancel)
            {
                throw new BadRequestException(
                    $"Chỉ cho phép hủy đơn hàng trước thời điểm diễn ra sự kiện ít nhất 3 ngày (trước {deadlineToCancel:dd/MM/yyyy HH:mm} UTC).");
            }
        }

        // 4. Mở Explicit Database Transaction qua Unit of Work
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            // 5. Duyệt qua từng OrderDetail, sắp xếp TicketId tăng dần để chống Deadlock
            var sortedDetails = order.OrderDetails.OrderBy(d => d.TicketId).ToList();
            var updatedStockList = new List<(Guid EventId, Guid TicketTypeId, int NewQuantity)>();

            foreach (var detail in sortedDetails)
            {
                // Gọi Repository lấy dòng Ticket kèm theo SQL Query Hint: WITH (UPDLOCK, ROWLOCK)
                var ticket = await _unitOfWork.Tickets.GetByIdWithLockAsync(detail.TicketId, cancellationToken);
                if (ticket == null)
                {
                    throw new NotFoundException("TicketType", detail.TicketId);
                }

                // Cập nhật khôi phục tồn kho vé (Symmetry with Checkout)
                ticket.AvailableQuantity += detail.Quantity;
                _unitOfWork.Tickets.Update(ticket);
                updatedStockList.Add((ticket.EventId, ticket.Id, ticket.AvailableQuantity));
            }

            // 6. Chuyển trạng thái Order trong Domain Entity qua phương thức nghiệp vụ .Cancel(reason)
            order.Cancel(request.Reason);

            // 7. Lưu thay đổi và Commit Transaction
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _unitOfWork.CommitTransactionAsync(cancellationToken);

            // 8. Bắn sự kiện thời gian thực thông báo tồn kho mới sau khi DB Transaction commit thành công
            foreach (var update in updatedStockList)
            {
                _ = _ticketNotificationService.NotifyStockUpdatedAsync(update.EventId, update.TicketTypeId, update.NewQuantity);
            }

            // 9. Trả về Response DTO
            var response = _mapper.Map<OrderResponse>(order);
            if (order.User != null)
            {
                response.UserName = order.User.Name;
            }
            return response;
        }
        catch (Exception)
        {
            // Bất kỳ lỗi gì xảy ra, lập tức Rollback Transaction
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw;
        }
    }

    public async Task<OrderResponse> ProcessPaymentAsync(
        Guid orderId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        // 1. Lấy thông tin đơn hàng kèm chi tiết
        var order = await _unitOfWork.Orders.GetByIdWithDetailsAsync(orderId, cancellationToken);
        if (order == null)
        {
            throw new NotFoundException("Order", orderId);
        }

        // 2. Kiểm tra quyền sở hữu (Customer chỉ thanh toán đơn của mình, Admin có thể hỗ trợ thanh toán)
        if (!isAdmin && order.UserId != userId)
        {
            throw new ForbiddenException("Bạn không có quyền thanh toán đơn hàng của người dùng khác.");
        }

        // 3. Kiểm tra thời hạn giữ chỗ 15 phút
        var expireTime = order.CreatedAt.AddMinutes(15);
        if (DateTime.UtcNow > expireTime && order.Status == OrderStatus.Pending)
        {
            throw new BadRequestException("Thời hạn giữ vé 15 phút của đơn hàng đã kết thúc. Vui lòng đặt vé lại.");
        }

        // 4. Chuyển trạng thái sang Paid bằng Rich Domain Model method
        order.CompletePayment();

        // 5. Lưu trạng thái xuống cơ sở dữ liệu
        _unitOfWork.Orders.Update(order);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Đơn hàng #{OrderId} của User #{UserId} đã thanh toán thành công lúc {Time}.", order.Id, userId, DateTime.UtcNow);

        var response = _mapper.Map<OrderResponse>(order);
        if (order.User != null)
        {
            response.UserName = order.User.Name;
        }
        return response;
    }

    public async Task<PagedResult<OrderResponse>> GetMyOrdersAsync(
        Guid userId,
        PaginationParams paginationParams,
        string? sortBy = null,
        CancellationToken cancellationToken = default)
    {
        var query = _unitOfWork.Orders.GetQueryable()
            .Where(o => o.UserId == userId);

        // 1. Áp dụng Dynamic Sorting với Fallback Deterministic Order (CreatedAt DESC)
        query = query.ApplySorting(
            sortBy: sortBy,
            columnMap: OrderColumnMap,
            defaultSort: o => o.CreatedAt,
            defaultAscending: false);

        // 2. Projection sang OrderResponse DTO (bao gồm cả Details và Status)
        var projectedQuery = query.Select(o => new OrderResponse
        {
            OrderId = o.Id,
            UserId = o.UserId,
            UserName = o.User != null ? o.User.Name : string.Empty,
            TotalPrice = o.TotalPrice,
            Status = o.Status,
            CancelReason = o.CancelReason,
            CancelledAt = o.CancelledAt,
            CreatedAt = o.CreatedAt,
            Details = o.OrderDetails.Select(d => new OrderItemResponse
            {
                TicketTypeId = d.TicketId,
                TicketTypeName = d.Ticket != null ? d.Ticket.TicketType : string.Empty,
                Price = d.Price,
                Quantity = d.Quantity
            }).ToList()
        });

        // 3. Phân trang 100% tại SQL Server
        return await projectedQuery.ToPagedListAsync(
            paginationParams.PageIndex,
            paginationParams.PageSize,
            cancellationToken);
    }

    public async Task ReleaseExpiredOrdersAsync(CancellationToken cancellationToken = default)
    {
        // 1. Đặt ngưỡng thời gian hết hạn (các đơn Pending được tạo trước 15 phút so với hiện tại)
        var expireThreshold = DateTime.UtcNow.AddMinutes(-15);

        // 2. Lấy danh sách các đơn hàng hết hạn thanh toán
        var expiredOrders = await _unitOfWork.Orders.GetExpiredPendingOrdersAsync(expireThreshold, cancellationToken);
        if (!expiredOrders.Any())
        {
            return;
        }

        _logger.LogInformation("Phát hiện {Count} đơn hàng quá hạn giữ chỗ cần thu hồi vé.", expiredOrders.Count);

        // 3. Xử lý từng đơn hàng trong một Explicit Transaction riêng lẻ
        foreach (var order in expiredOrders)
        {
            await _unitOfWork.BeginTransactionAsync(cancellationToken);

            try
            {
                // Sắp xếp các OrderDetails theo TicketId tăng dần để ngăn ngừa Deadlock khi xin Pessimistic Lock
                var sortedDetails = order.OrderDetails.OrderBy(d => d.TicketId).ToList();
                var updatedStockList = new List<(Guid EventId, Guid TicketTypeId, int NewQuantity)>();

                foreach (var detail in sortedDetails)
                {
                    // Xin khóa Pessimistic Lock (WITH UPDLOCK, ROWLOCK) trên dòng vé
                    var ticket = await _unitOfWork.Tickets.GetByIdWithLockAsync(detail.TicketId, cancellationToken);
                    if (ticket != null)
                    {
                        // Hoàn trả lại số lượng tồn kho
                        ticket.AvailableQuantity += detail.Quantity;
                        _unitOfWork.Tickets.Update(ticket);
                        updatedStockList.Add((ticket.EventId, ticket.Id, ticket.AvailableQuantity));
                    }
                }

                // Chuyển trạng thái Order sang Expired qua Domain Method
                order.MarkAsExpired();

                // Lưu thay đổi và Commit Transaction
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                await _unitOfWork.CommitTransactionAsync(cancellationToken);

                // Bắn sự kiện thời gian thực thông báo tồn kho mới sau khi DB Transaction commit thành công
                foreach (var update in updatedStockList)
                {
                    _ = _ticketNotificationService.NotifyStockUpdatedAsync(update.EventId, update.TicketTypeId, update.NewQuantity);
                }

                _logger.LogInformation("Đã thu hồi thành công đơn hàng hết hạn #{OrderId}.", order.Id);
            }
            catch (Exception ex)
            {
                // Nếu 1 đơn hàng bị lỗi, lập tức Rollback đơn đó và tiếp tục xử lý các đơn hàng khác
                await _unitOfWork.RollbackTransactionAsync(cancellationToken);
                _logger.LogError(ex, "Lỗi xảy ra khi thu hồi đơn hàng #{OrderId}.", order.Id);
            }
        }
    }
}