namespace FlashTicket.Application.DTOs;

public record CreateTicketRequest(Guid EventId, string TicketType, decimal Price, int TotalQuantity);