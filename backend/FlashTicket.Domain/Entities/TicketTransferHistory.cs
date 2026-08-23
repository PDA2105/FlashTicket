using System;

namespace FlashTicket.Domain.Entities;

public class TicketTransferHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TicketItemId { get; set; }
    public Guid FromUserId { get; set; }
    public Guid ToUserId { get; set; }
    public string OldQrCodeToken { get; set; } = string.Empty;
    public string NewQrCodeToken { get; set; } = string.Empty;
    public DateTime TransferredAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public virtual TicketItem TicketItem { get; set; } = null!;
    public virtual User FromUser { get; set; } = null!;
    public virtual User ToUser { get; set; } = null!;
}
