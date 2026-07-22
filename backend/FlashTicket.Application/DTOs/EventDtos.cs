namespace FlashTicket.Application.DTOs;

public record CreateEventRequest(string Title, string Description, string Location, DateTime StartTime, DateTime EndTime);
public record UpdateEventRequest(string Title, string Description, string Location, DateTime StartTime, DateTime EndTime);