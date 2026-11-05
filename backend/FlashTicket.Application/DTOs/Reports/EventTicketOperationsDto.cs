using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Reports;

public class DailyEventTicketStatDto
{
    public string Date { get; set; } = string.Empty; // "yyyy-MM-dd"
    public int PurchasedCount { get; set; }
    public decimal PurchasedAmount { get; set; }
    public int CheckedInCount { get; set; }
    public int ResaleListedCount { get; set; }
    public int ResaleSoldCount { get; set; }
    public decimal ResaleSoldAmount { get; set; }
}

public class EventTicketItemOperationDto
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public string TicketTypeName { get; set; } = string.Empty;
    public decimal OriginalPrice { get; set; }
    public string OwnerName { get; set; } = string.Empty;
    public string OwnerEmail { get; set; } = string.Empty;
    public string QrCodeToken { get; set; } = string.Empty;
    public bool IsUsed { get; set; }
    public DateTime? UsedAt { get; set; }
    public bool IsListedForResale { get; set; }
    public string? ResaleStatus { get; set; } // "Available", "Sold", "Cancelled", null
    public decimal? ResalePrice { get; set; }
    public int TransferCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class EventTicketOperationsResponse
{
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public int TotalCapacity { get; set; }
    public int TotalSold { get; set; }
    public int TotalCheckedIn { get; set; }
    public double CheckInRate { get; set; } // % check-in / sold
    public int TotalResaleListed { get; set; }
    public int TotalResaleSold { get; set; }
    public decimal TotalOriginalRevenue { get; set; }
    public decimal TotalResaleVolume { get; set; }
    public List<string> TicketTypes { get; set; } = new();
    public List<DailyEventTicketStatDto> DailyStats { get; set; } = new();
    public PagedResult<EventTicketItemOperationDto> Tickets { get; set; } = new();
}

public class EventTicketOperationsFilterRequest
{
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public string? TicketTypeName { get; set; }
    public string? Status { get; set; } // "all", "valid", "used", "resale_available", "resale_sold"
    public string? SearchTerm { get; set; }
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

