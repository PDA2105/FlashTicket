namespace FlashTicket.Domain.Entities;

public class SystemStatus
{
    public string Message { get; set; } = "FlashTicket API đã sẵn sàng cấu trúc 4 lớp!";
    public DateTime CheckedAt { get; set; } = DateTime.UtcNow;
}