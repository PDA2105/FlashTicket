using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

/// <summary>
/// Giao tiếp dịch vụ khóa phân tán (Distributed Lock) bảo vệ tài nguyên chia sẻ
/// </summary>
public interface IDistributedLockService
{
    /// <summary>
    /// Cố gắng giành quyền sở hữu khóa trong một khoảng thời gian chờ (waitTime)
    /// </summary>
    /// <param name="key">Định danh khóa (Ví dụ: lock:ticket:{ticketTypeId})</param>
    /// <param name="expiry">Thời gian khóa tự động hết hạn phòng trường hợp crash</param>
    /// <param name="waitTime">Thời gian tối đa kiên nhẫn chờ thử lại nếu khóa đang bị giữ</param>
    /// <param name="retryDelay">Khoảng thời gian nghỉ giữa các lần thử lại</param>
    /// <param name="cancellationToken">Token hủy thao tác</param>
    /// <returns>Chuỗi ngẫu nhiên (lockValue) đại diện cho quyền sở hữu khóa, hoặc null nếu hết thời gian chờ mà không lấy được</returns>
    Task<string?> AcquireLockAsync(
        string key, 
        TimeSpan expiry, 
        TimeSpan waitTime, 
        TimeSpan retryDelay, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Giải phóng khóa an toàn bằng việc kiểm tra khớp giá trị sở hữu (Owner Check)
    /// </summary>
    /// <param name="key">Định danh khóa</param>
    /// <param name="lockValue">Mã sở hữu đã được cấp khi AcquireLock thành công</param>
    Task ReleaseLockAsync(string key, string lockValue);
}
