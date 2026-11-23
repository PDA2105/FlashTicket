using System;
using System.Threading.Tasks;
using FlashTicket.API.Hubs;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;

namespace FlashTicket.API.Services;

public class TicketNotificationService : ITicketNotificationService
{
    private readonly IHubContext<TicketHub> _hubContext;
    private readonly ILogger<TicketNotificationService> _logger;

    public TicketNotificationService(
        IHubContext<TicketHub> hubContext, 
        ILogger<TicketNotificationService> logger)
    {
        _hubContext = hubContext;
        _logger = logger;
    }

    public async Task NotifyStockUpdatedAsync(Guid eventId, Guid ticketTypeId, int newAvailableQuantity)
    {
        string groupName = $"event-{eventId}";

        try
        {
            // Bắn sự kiện "StockUpdated" tới đúng Group của Sự kiện
            await _hubContext.Clients.Group(groupName).SendAsync("StockUpdated", new
            {
                EventId = eventId,
                TicketTypeId = ticketTypeId,
                AvailableQuantity = newAvailableQuantity,
                Timestamp = DateTime.UtcNow
            });

            _logger.LogInformation("Đã bắn sự kiện StockUpdated cho Event {EventId}, Ticket {TicketId}: {Quantity} vé còn lại.",
                eventId, ticketTypeId, newAvailableQuantity);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi xảy ra khi bắn SignalR StockUpdated tới Group {GroupName}", groupName);
        }
    }
}
