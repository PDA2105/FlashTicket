using System;

namespace FlashTicket.Application.DTOs.Tickets;

public record CheckInTicketRequest(string QrCodeToken);

public class CheckInTicketResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public TicketItemResponse? Ticket { get; set; }
    public DateTime? CheckedInAt { get; set; }
}

