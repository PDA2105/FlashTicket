using System;

namespace FlashTicket.Application.DTOs.Tickets;

public class TicketItemResponse
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public Guid TicketId { get; set; }
    public string TicketTypeName { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string EventLocation { get; set; } = string.Empty;
    public DateTime? EventStartTime { get; set; }
    public DateTime? EventEndTime { get; set; }
    public Guid OwnerId { get; set; }
    public string OwnerName { get; set; } = string.Empty;
    public string QrCodeToken { get; set; } = string.Empty;
    public int TransferCount { get; set; }
    public int MaxAllowedTransfers { get; set; }
    public bool IsUsed { get; set; }
    public DateTime? UsedAt { get; set; }
    public bool IsListedForResale { get; set; }
    public Guid? ActiveResaleListingId { get; set; }
    public decimal? ResalePrice { get; set; }
    public DateTime CreatedAt { get; set; }
}
