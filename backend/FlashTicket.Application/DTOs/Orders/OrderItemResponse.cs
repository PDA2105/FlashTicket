using System;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderItemResponse
{
    public Guid TicketTypeId { get; set; }
    public string TicketTypeName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Price { get; set; } // Snapshot price
}