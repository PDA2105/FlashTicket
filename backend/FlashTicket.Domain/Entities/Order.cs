using System;

namespace FlashTicket.Domain.Entities
{
    public class Order
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }   // Khóa ngoại hướng về User
        public Guid TicketId { get; set; } // Khóa ngoại hướng về Ticket
        public int Quantity { get; set; }
        public decimal TotalPrice { get; set; }
        public string Status { get; set; } = "Pending"; // Pending, Paid, Cancelled
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation Properties
        public virtual User User { get; set; } = null!;
        public virtual Ticket Ticket { get; set; } = null!;
    }
}