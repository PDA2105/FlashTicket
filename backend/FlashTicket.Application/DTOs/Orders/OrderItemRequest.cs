using System;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderItemRequest
{
    public Guid TicketTypeId { get; set; } // Khớp với TicketId trong Database
    public int Quantity { get; set; }
}