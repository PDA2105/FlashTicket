using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Orders;

public class CreateOrderRequest
{
    public List<OrderItemRequest> Items { get; set; } = new();
}