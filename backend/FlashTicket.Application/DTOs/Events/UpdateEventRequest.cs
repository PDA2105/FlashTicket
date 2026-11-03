using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Events;

public class UpdateTicketTierRequest
{
    public Guid Id { get; set; }
    public decimal Price { get; set; }
}

public class UpdateEventRequest
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public List<UpdateTicketTierRequest>? Tickets { get; set; }
}
