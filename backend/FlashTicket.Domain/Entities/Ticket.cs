using System;
using System.Collections.Generic;

namespace FlashTicket.Domain.Entities
{
    public class Ticket
    {
        public Guid Id { get; set; }
        public Guid EventId { get; set; } // Khóa ngoại hướng về Event
        public string TicketType { get; set; } = "Standard"; // VIP hoặc Standard
        public decimal Price { get; set; }
        public int TotalQuantity { get; set; }
        public int AvailableQuantity { get; set; } // Trường chí mạng để check/trừ vé
        public byte[] RowVersion { get; set; } = null!;

        // Navigation Properties
        public virtual Event Event { get; set; } = null!;
        
        // Mối quan hệ: Một Ticket có nhiều Order
        public virtual ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();
    }
}