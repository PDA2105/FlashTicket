using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Tickets;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/tickets")]
public class TicketsController : ControllerBase
{
    private readonly ITicketService _ticketService;

    public TicketsController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    /// <summary>
    /// Endpoint Lấy danh sách toàn bộ vé điện tử của người dùng hiện tại
    /// </summary>
    [HttpGet("my-tickets")]
    [Authorize]
    [ProducesResponseType(typeof(List<TicketItemResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMyTickets(CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var result = await _ticketService.GetMyTicketsAsync(userId, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Endpoint Lấy danh sách vé điện tử thuộc một đơn hàng cụ thể
    /// </summary>
    [HttpGet("order/{orderId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(List<TicketItemResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTicketsByOrder(
        [FromRoute] Guid orderId, 
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var isAdmin = User.IsInRole("Admin");

        var result = await _ticketService.GetTicketsByOrderIdAsync(orderId, userId, isAdmin, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Endpoint Chuyển nhượng vé cho người dùng khác theo Email
    /// Giới hạn tối đa 2 lần chuyển nhượng để phòng chống phe vé
    /// </summary>
    [HttpPost("transfer")]
    [Authorize]
    [ProducesResponseType(typeof(TicketItemResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TransferTicket(
        [FromBody] TransferTicketRequest request, 
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var currentUserId = Guid.Parse(userIdClaim);

        var result = await _ticketService.TransferTicketAsync(currentUserId, request, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Endpoint Soát vé / Đổi vé cứng tại cổng bằng cách quét mã QR Code Token (Chỉ dành cho Admin và Nhân viên Staff)
    /// </summary>
    [HttpPost("check-in")]
    [Authorize(Roles = "Admin,Staff")]
    [ProducesResponseType(typeof(CheckInTicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CheckInTicket(
        [FromBody] CheckInTicketRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _ticketService.CheckInTicketAsync(request, cancellationToken);
        return Ok(result);
    }
}
