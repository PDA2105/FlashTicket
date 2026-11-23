using System;

namespace FlashTicket.Domain.Entities;

/// <summary>
/// Thực thể Vé Điện Tử đã được phát hành chính thức sau khi đơn hàng thanh toán thành công
/// </summary>
public class IssuedTicket
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public Guid OrderDetailId { get; set; }
    public Guid TicketTypeId { get; set; }
    public Guid UserId { get; set; }
    
    // Mã vé duy nhất dùng để quét QR Check-in (Ví dụ: FT-MUSIC-A1B2C3D4)
    public string TicketCode { get; set; } = null!;
    
    // Trạng thái đã check-in qua cổng sự kiện chưa
    public bool IsUsed { get; set; } = false;
    public DateTime? UsedAt { get; set; }
    
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public virtual Order Order { get; set; } = null!;
    public virtual OrderDetail OrderDetail { get; set; } = null!;
    public virtual Ticket TicketType { get; set; } = null!;
    public virtual User User { get; set; } = null!;
}
