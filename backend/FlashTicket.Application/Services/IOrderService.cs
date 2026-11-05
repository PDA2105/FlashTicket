using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Common.Models;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Orders;

namespace FlashTicket.Application.Services;

public interface IOrderService
{
    Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// Lấy chi tiết thông tin đơn hàng theo Id
    /// </summary>
    Task<OrderResponse> GetOrderByIdAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Hủy đơn hàng và hoàn trả tồn kho vé với Pessimistic Locking
    /// </summary>
    Task<OrderResponse> CancelOrderAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancelOrderRequest request, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Xác nhận thanh toán thành công cho đơn hàng (chuyển sang trạng thái Paid)
    /// </summary>
    Task<OrderResponse> ProcessPaymentAsync(
        Guid orderId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Lấy danh sách đơn hàng cá nhân của người dùng có hỗ trợ phân trang và sắp xếp động
    /// </summary>
    Task<PagedResult<OrderResponse>> GetMyOrdersAsync(
        Guid userId,
        PaginationParams paginationParams,
        string? sortBy = null,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Quét và tự động thu hồi số lượng vé tồn kho của các đơn hàng quá hạn thanh toán
    /// </summary>
    Task ReleaseExpiredOrdersAsync(CancellationToken cancellationToken = default);
}