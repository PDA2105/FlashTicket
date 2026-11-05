using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Reports;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/admin/reports")]
[Authorize(Roles = "Admin")]
public class AdminReportsController : ControllerBase
{
    private readonly IReportService _reportService;

    public AdminReportsController(IReportService reportService)
    {
        _reportService = reportService;
    }

    /// <summary>
    /// Endpoint Báo cáo Tài chính, Doanh thu và Chiết khấu từng sự kiện dành riêng cho Admin
    /// </summary>
    [HttpGet("finance")]
    [ProducesResponseType(typeof(FinanceReportResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetFinanceReport(
        [FromQuery] decimal commissionRate = 0.05m,
        CancellationToken cancellationToken = default)
    {
        var result = await _reportService.GetFinanceReportAsync(commissionRate, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Endpoint Báo cáo Vận hành vé chi tiết theo sự kiện (Vé mua mới, Vé đổi/check-in, Vé bán lại theo ngày)
    /// </summary>
    [HttpGet("events/{eventId}/ticket-operations")]
    [ProducesResponseType(typeof(EventTicketOperationsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetEventTicketOperations(
        System.Guid eventId,
        [FromQuery] EventTicketOperationsFilterRequest filter,
        CancellationToken cancellationToken = default)
    {
        var result = await _reportService.GetEventTicketOperationsAsync(eventId, filter, cancellationToken);
        return Ok(result);
    }
}

