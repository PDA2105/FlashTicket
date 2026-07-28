using System;

namespace FlashTicket.Application.DTOs.Events;

public record TicketResponse(
    Guid Id,
    Guid EventId,
    string TicketType,
    decimal Price,
    int TotalQuantity,
    int AvailableQuantity
);
