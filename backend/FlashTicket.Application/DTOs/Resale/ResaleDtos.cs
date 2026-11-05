using System;

namespace FlashTicket.Application.DTOs.Resale;

public class ResaleEventSummaryResponse
{
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string EventDescription { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public int AvailableResaleTicketsCount { get; set; }
    public decimal MinResalePrice { get; set; }
    public decimal MaxResalePrice { get; set; }
}

public class ResaleListingResponse
{
    public Guid Id { get; set; }
    public Guid TicketItemId { get; set; }
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string EventLocation { get; set; } = string.Empty;
    public DateTime EventStartTime { get; set; }
    public DateTime EventEndTime { get; set; }
    public string TicketTypeName { get; set; } = string.Empty;
    public decimal OriginalPrice { get; set; }
    public decimal ResalePrice { get; set; }
    public decimal DiscountAmount { get; set; }
    public int DiscountPercent { get; set; }
    public Guid SellerId { get; set; }
    public string SellerName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreateResaleListingRequest(
    Guid TicketItemId,
    decimal ResalePrice,
    string? Note
);

public record PurchaseResaleTicketResponse(
    bool Success,
    string Message,
    Guid NewTicketItemId,
    string NewQrCodeToken,
    Guid EventId,
    string EventTitle,
    string TicketTypeName,
    decimal PricePaid,
    DateTime PurchasedAt
);

