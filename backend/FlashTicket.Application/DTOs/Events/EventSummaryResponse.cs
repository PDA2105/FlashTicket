using System;

namespace FlashTicket.Application.DTOs.Events;

public record EventSummaryResponse(
    Guid Id,
    string Title,
    string Description,
    string Location,
    DateTime StartTime,
    DateTime EndTime,
    DateTime CreatedAt,
    decimal? MinPrice = null
);
