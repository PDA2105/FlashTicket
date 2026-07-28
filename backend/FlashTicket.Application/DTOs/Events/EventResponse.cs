using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Events;

public record EventResponse(
    Guid Id,
    string Title,
    string Description,
    string Location,
    DateTime StartTime,
    DateTime EndTime,
    DateTime CreatedAt,
    List<TicketResponse> Tickets
);
