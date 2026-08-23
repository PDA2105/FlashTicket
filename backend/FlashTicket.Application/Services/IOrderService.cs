using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Orders;

namespace FlashTicket.Application.Services;

public interface IOrderService
{
    Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// Hủy đơn hàng và hoàn trả tồn kho vé với Pessimistic Locking
    /// </summary>
    Task<OrderResponse> CancelOrderAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancelOrderRequest request, 
        CancellationToken cancellationToken = default);
}