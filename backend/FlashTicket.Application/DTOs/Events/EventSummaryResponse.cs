using System;

namespace FlashTicket.Application.DTOs.Events;

public class EventSummaryResponse
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public DateTime CreatedAt { get; set; }
    public decimal? MinPrice { get; set; }
    public int TotalAvailableTickets { get; set; }
    public int TotalTickets { get; set; }
    public string? Category { get; set; }
}
