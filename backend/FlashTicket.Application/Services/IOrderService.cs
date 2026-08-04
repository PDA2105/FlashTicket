using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Orders;

namespace FlashTicket.Application.Services;

public interface IOrderService
{
    Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default);
}