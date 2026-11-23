using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderResponse
{
    public Guid OrderId { get; set; }
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? PaymentTransactionId { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<OrderItemResponse> Details { get; set; } = new();
    public List<FlashTicket.Application.DTOs.Payments.IssuedTicketResponse> IssuedTickets { get; set; } = new();
}