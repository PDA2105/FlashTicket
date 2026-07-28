using System.ComponentModel.DataAnnotations;

namespace FlashTicket.Application.DTOs.Events;

public record CreateTicketInEventRequest(
    string TicketType,
    decimal Price,
    int TotalQuantity
);
