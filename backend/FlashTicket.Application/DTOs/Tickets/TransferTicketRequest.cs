using System;

namespace FlashTicket.Application.DTOs.Tickets;

public class TransferTicketRequest
{
    public Guid TicketItemId { get; set; }
    public string ReceiverEmail { get; set; } = string.Empty;
}
