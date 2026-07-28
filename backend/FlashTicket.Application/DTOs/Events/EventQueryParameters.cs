using System;

namespace FlashTicket.Application.DTOs.Events;

public class EventQueryParameters
{
    public string? SearchTerm { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? SortBy { get; set; } = "StartTime";
    public bool IsDescending { get; set; } = false;
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
