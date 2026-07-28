using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Events;

public record CreateEventRequest(
    string Title,
    string Description,
    string Location,
    DateTime StartTime,
    DateTime EndTime,
    List<CreateTicketInEventRequest> Tickets
);
