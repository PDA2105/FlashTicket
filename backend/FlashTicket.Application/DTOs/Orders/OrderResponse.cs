using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderResponse
{
    public Guid OrderId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public List<OrderItemResponse> Details { get; set; } = new();
}