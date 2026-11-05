using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Reports;

namespace FlashTicket.Application.Services;

public interface IReportService
{
    /// <summary>
    /// Thống kê doanh thu, chiết khấu và số tiền thực nhận của từng sự kiện
    /// </summary>
    Task<FinanceReportResponse> GetFinanceReportAsync(
        decimal commissionRate = 0.05m, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Thống kê vận hành chi tiết của một sự kiện theo ngày: Vé mua mới, Vé check-in, Vé bán lại
    /// </summary>
    Task<EventTicketOperationsResponse> GetEventTicketOperationsAsync(
        Guid eventId,
        EventTicketOperationsFilterRequest filter,
        CancellationToken cancellationToken = default);
}

