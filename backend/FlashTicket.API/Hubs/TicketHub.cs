using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;

namespace FlashTicket.API.Hubs;

/// <summary>
/// Hub SignalR quản lý kết nối thời gian thực cho sự kiện và cập nhật vé
/// </summary>
public class TicketHub : Hub
{
    private readonly ILogger<TicketHub> _logger;

    public TicketHub(ILogger<TicketHub> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Client gọi khi mở xem trang chi tiết của một sự kiện cụ thể
    /// </summary>
    public async Task JoinEventGroup(string eventId)
    {
        string groupName = $"event-{eventId}";
        await Groups.AddToGroupAsync(Context.ConnectionId, groupName);
        _logger.LogInformation("Connection {ConnectionId} đã tham gia nhóm {GroupName}", Context.ConnectionId, groupName);
    }

    /// <summary>
    /// Client gọi khi chuyển sang trang khác hoặc đóng modal sự kiện
    /// </summary>
    public async Task LeaveEventGroup(string eventId)
    {
        string groupName = $"event-{eventId}";
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, groupName);
        _logger.LogInformation("Connection {ConnectionId} đã rời nhóm {GroupName}", Context.ConnectionId, groupName);
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogDebug("Connection {ConnectionId} đã ngắt kết nối.", Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }
}
