using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace FlashTicket.Infrastructure.Workers;

/// <summary>
/// Background Worker chạy ngầm định kỳ thu hồi các đơn hàng quá hạn thanh toán
/// </summary>
public class ExpiredOrderCleanupWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ExpiredOrderCleanupWorker> _logger;
    
    // Sử dụng PeriodicTimer của .NET (chạy định kỳ mỗi 30 giây)
    private readonly PeriodicTimer _timer = new(TimeSpan.FromSeconds(30));

    public ExpiredOrderCleanupWorker(
        IServiceScopeFactory scopeFactory, 
        ILogger<ExpiredOrderCleanupWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("🚀 ExpiredOrderCleanupWorker đã khởi chạy.");

        try
        {
            while (await _timer.WaitForNextTickAsync(stoppingToken))
            {
                _logger.LogDebug("Chạy chu kỳ quét đơn hàng quá hạn...");

                // Khởi tạo một DI Scope mới cho mỗi chu kỳ lặp
                using var scope = _scopeFactory.CreateScope();
                
                // Resolve IOrderService từ Scope vừa tạo
                var orderService = scope.ServiceProvider.GetRequiredService<IOrderService>();
                
                // Thực thi tác vụ thu hồi vé
                await orderService.ReleaseExpiredOrdersAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException)
        {
            _logger.LogInformation("ExpiredOrderCleanupWorker đã nhận lệnh dừng tác vụ.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi nghiêm trọng không mong muốn trong ExpiredOrderCleanupWorker.");
        }
    }
}
