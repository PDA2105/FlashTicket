using System;

namespace FlashTicket.Application.DTOs.Payments;

public record IssuedTicketResponse
{
    public Guid Id { get; init; }
    public Guid OrderId { get; init; }
    public Guid OrderDetailId { get; init; }
    public Guid TicketTypeId { get; init; }
    public string TicketTypeName { get; init; } = string.Empty;
    public decimal Price { get; init; }
    public string EventName { get; init; } = string.Empty;
    public string EventLocation { get; init; } = string.Empty;
    public DateTime EventDate { get; init; }
    public string TicketCode { get; init; } = string.Empty;
    public bool IsUsed { get; init; }
    public DateTime? UsedAt { get; init; }
    public DateTime IssuedAt { get; init; }

    public IssuedTicketResponse() { }

    public IssuedTicketResponse(
        Guid id,
        Guid orderId,
        Guid orderDetailId,
        Guid ticketTypeId,
        string ticketTypeName,
        decimal price,
        string eventName,
        string eventLocation,
        DateTime eventDate,
        string ticketCode,
        bool isUsed,
        DateTime? usedAt,
        DateTime issuedAt)
    {
        Id = id;
        OrderId = orderId;
        OrderDetailId = orderDetailId;
        TicketTypeId = ticketTypeId;
        TicketTypeName = ticketTypeName;
        Price = price;
        EventName = eventName;
        EventLocation = eventLocation;
        EventDate = eventDate;
        TicketCode = ticketCode;
        IsUsed = isUsed;
        UsedAt = usedAt;
        IssuedAt = issuedAt;
    }
}
