using System;

namespace FlashTicket.Application.DTOs.Events;

public class EventQueryParameters
{
    public string? SearchTerm { get; set; }
    public string? Category { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public string? SortBy { get; set; } = "startdate_asc";
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
