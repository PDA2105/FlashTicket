using System;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

/// <summary>
/// Giao diện dịch vụ phát tán sự kiện thời gian thực liên quan đến tồn kho vé
/// </summary>
public interface ITicketNotificationService
{
    /// <summary>
    /// Gửi thông báo cập nhật số lượng tồn kho tới toàn bộ Client đang theo dõi sự kiện
    /// </summary>
    /// <param name="eventId">Mã sự kiện</param>
    /// <param name="ticketTypeId">Mã loại vé thay đổi</param>
    /// <param name="newAvailableQuantity">Số lượng tồn kho mới nhất</param>
    Task NotifyStockUpdatedAsync(Guid eventId, Guid ticketTypeId, int newAvailableQuantity);
}
