namespace FlashTicket.Application.DTOs;

public record CreateTicketRequest(Guid EventId, string TicketType, decimal Price, int TotalQuantity);
public record TicketTypeResponse(Guid Id, Guid EventId, string TicketType, decimal Price, int TotalQuantity, int AvailableQuantity);