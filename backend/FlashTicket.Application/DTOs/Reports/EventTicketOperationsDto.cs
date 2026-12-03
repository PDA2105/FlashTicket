using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Reports;

public record DailyEventTicketStatDto
{
    public string Date { get; init; } = string.Empty; // "yyyy-MM-dd"
    public int PurchasedCount { get; init; }
    public decimal PurchasedAmount { get; init; }
    public int CheckedInCount { get; init; }
    public int ResaleListedCount { get; init; }
    public int ResaleSoldCount { get; init; }
    public decimal ResaleSoldAmount { get; init; }
}

public record EventTicketItemOperationDto
{
    public Guid Id { get; init; }
    public Guid OrderId { get; init; }
    public string OrderStatus { get; init; } = string.Empty; // "Pending", "Paid"
    public string TicketTypeName { get; init; } = string.Empty;
    public decimal OriginalPrice { get; init; }
    public string OwnerName { get; init; } = string.Empty;
    public string OwnerEmail { get; init; } = string.Empty;
    public string QrCodeToken { get; init; } = string.Empty;
    public bool IsUsed { get; init; }
    public DateTime? UsedAt { get; init; }
    public bool IsListedForResale { get; init; }
    public string? ResaleStatus { get; init; } // "Available", "Sold", "Cancelled", null
    public decimal? ResalePrice { get; init; }
    public int TransferCount { get; init; }
    public DateTime CreatedAt { get; init; }
}

public record EventTicketOperationsResponse
{
    public Guid EventId { get; init; }
    public string EventTitle { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTime StartTime { get; init; }
    public DateTime? EndTime { get; init; }
    public int TotalCapacity { get; init; }
    public int TotalSold { get; init; }
    public int TotalPending { get; init; }
    public int TotalCheckedIn { get; init; }
    public double CheckInRate { get; init; } // % check-in / sold
    public int TotalResaleListed { get; init; }
    public int TotalResaleSold { get; init; }
    public decimal TotalOriginalRevenue { get; init; }
    public decimal TotalResaleVolume { get; init; }
    public List<string> TicketTypes { get; init; } = new();
    public List<DailyEventTicketStatDto> DailyStats { get; init; } = new();
    public PagedResult<EventTicketItemOperationDto> Tickets { get; init; } = new();
}

public record EventTicketOperationsFilterRequest
{
    public DateTime? FromDate { get; init; }
    public DateTime? ToDate { get; init; }
    public string? TicketTypeName { get; init; }
    public string? Status { get; init; } // "all", "pending", "valid", "used", "resale_available", "resale_sold"
    public string? SearchTerm { get; init; }
    public int PageIndex { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}

