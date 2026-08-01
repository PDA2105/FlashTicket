using System;
using System.Collections.Generic;

namespace FlashTicket.Domain.Entities
{
    public class Event
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsDeleted { get; set; } = false;

        // Mối quan hệ: Một Event có nhiều Ticket
        public virtual ICollection<Ticket> Tickets { get; set; } = new List<Ticket>();
    }
}