using System;

namespace FlashTicket.Domain.Entities;

public class TicketItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public Guid TicketId { get; set; } // FK hướng tới Ticket (Loại vé)
    public Guid UserId { get; private set; } // Chủ sở hữu hiện tại của chiếc vé
    public string QrCodeToken { get; private set; } = Guid.NewGuid().ToString();
    public int TransferCount { get; private set; } = 0;
    public int MaxAllowedTransfers { get; set; } = 2; // Khống chế tối đa 2 lần chuyển nhượng (Chống Phe vé)
    public bool IsUsed { get; set; } = false;
    public DateTime? UsedAt { get; private set; }
    public bool IsListedForResale { get; private set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public virtual Order Order { get; set; } = null!;
    public virtual Ticket Ticket { get; set; } = null!;
    public virtual User User { get; set; } = null!;

    public TicketItem()
    {
    }

    public TicketItem(Guid orderId, Guid ticketId, Guid userId, int maxAllowedTransfers = 2)
    {
        Id = Guid.NewGuid();
        OrderId = orderId;
        TicketId = ticketId;
        UserId = userId;
        MaxAllowedTransfers = maxAllowedTransfers;
        QrCodeToken = Guid.NewGuid().ToString();
        TransferCount = 0;
        IsUsed = false;
        CreatedAt = DateTime.UtcNow;
    }

    /// <summary>
    /// Domain Method: Chuyển nhượng vé cho người dùng khác
    /// Vô hiệu hóa QR cũ và sinh mã QR hoàn toàn mới cho người nhận
    /// </summary>
    public void TransferTo(Guid newUserId)
    {
        if (IsUsed)
        {
            throw new InvalidOperationException("Vé này đã được soát vé sử dụng tại sự kiện, không thể chuyển nhượng.");
        }

        if (TransferCount >= MaxAllowedTransfers)
        {
            throw new InvalidOperationException($"Vé này đã đạt giới hạn chuyển nhượng tối đa ({MaxAllowedTransfers} lần) để phòng chống phe vé.");
        }

        if (UserId == newUserId)
        {
            throw new InvalidOperationException("Bạn không thể chuyển nhượng vé cho chính bản thân mình.");
        }

        // Đổi chủ sở hữu, sinh QR Code Token mới, tăng số lần đếm
        UserId = newUserId;
        QrCodeToken = Guid.NewGuid().ToString();
        TransferCount += 1;
        IsListedForResale = false;
    }

    /// <summary>
    /// Domain Method: Đánh dấu vé đang được niêm yết bán trên sàn Resale
    /// </summary>
    public void MarkAsListedForResale()
    {
        if (IsUsed)
        {
            throw new InvalidOperationException("Vé này đã được sử dụng hoặc đổi vé cứng, không thể đăng bán lại.");
        }

        if (IsListedForResale)
        {
            throw new InvalidOperationException("Vé này hiện đang được niêm yết trên sàn bán lại.");
        }

        if (TransferCount >= MaxAllowedTransfers)
        {
            throw new InvalidOperationException($"Vé này đã đạt giới hạn chuyển nhượng tối đa ({MaxAllowedTransfers} lần) để phòng chống phe vé.");
        }

        IsListedForResale = true;
    }

    /// <summary>
    /// Domain Method: Hủy niêm yết bán vé trên sàn Resale
    /// </summary>
    public void CancelResaleListing()
    {
        if (!IsListedForResale)
        {
            throw new InvalidOperationException("Vé này không nằm trong danh sách đăng bán lại.");
        }

        IsListedForResale = false;
    }

    /// <summary>
    /// Domain Method: Soát vé / Đổi vé cứng (Check-in)
    /// </summary>
    public void MarkAsUsed(DateTime? usedAt = null)
    {
        if (IsUsed)
        {
            throw new InvalidOperationException("Vé này đã được soát vé / đổi vé cứng trước đó.");
        }

        if (IsListedForResale)
        {
            throw new InvalidOperationException("Vé đang được niêm yết trên sàn Resale, không thể check-in.");
        }

        IsUsed = true;
        UsedAt = usedAt ?? DateTime.UtcNow;
    }
}
