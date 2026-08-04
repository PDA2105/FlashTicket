using System;

namespace FlashTicket.Domain.Entities;

public class OrderDetail
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public Guid TicketId { get; set; }
    public int Quantity { get; set; }
    public decimal Price { get; set; } // Giá snapshot thực tế tại thời điểm mua

    // Navigation Properties
    public virtual Order Order { get; set; } = null!;
    public virtual Ticket Ticket { get; set; } = null!;
}