using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Resale;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/resale-tickets")]
public class ResaleTicketsController : ControllerBase
{
    private readonly IResaleTicketService _resaleTicketService;

    public ResaleTicketsController(IResaleTicketService resaleTicketService)
    {
        _resaleTicketService = resaleTicketService;
    }

    /// <summary>
    /// Lấy danh sách các sự kiện hiện đang có vé pass lại trên sàn Resale (Public)
    /// </summary>
    [HttpGet("events")]
    [ProducesResponseType(typeof(List<ResaleEventSummaryResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetResaleEvents(CancellationToken cancellationToken)
    {
        var result = await _resaleTicketService.GetResaleEventsAsync(cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Lấy danh sách các vé đang được niêm yết bán lại của một sự kiện cụ thể (Public)
    /// </summary>
    [HttpGet("events/{eventId:guid}")]
    [ProducesResponseType(typeof(List<ResaleListingResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetListingsByEventId(
        [FromRoute] Guid eventId, 
        CancellationToken cancellationToken)
    {
        var result = await _resaleTicketService.GetListingsByEventIdAsync(eventId, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Đăng bán lại một chiếc vé chưa sử dụng lên sàn Resale
    /// </summary>
    [HttpPost("list")]
    [Authorize]
    [ProducesResponseType(typeof(ResaleListingResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateListing(
        [FromBody] CreateResaleListingRequest request,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var sellerId = Guid.Parse(userIdClaim);
        var result = await _resaleTicketService.CreateListingAsync(sellerId, request, cancellationToken);
        return CreatedAtAction(nameof(GetListingsByEventId), new { eventId = result.EventId }, result);
    }

    /// <summary>
    /// Hủy niêm yết bán lại vé và khôi phục mã QR vé cho người bán
    /// </summary>
    [HttpPost("{id:guid}/cancel")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CancelListing(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var sellerId = Guid.Parse(userIdClaim);
        await _resaleTicketService.CancelListingAsync(sellerId, id, cancellationToken);
        return Ok(new { Message = "Đã hủy niêm yết vé trên sàn Resale thành công." });
    }

    /// <summary>
    /// Hủy niêm yết bán lại vé theo mã vé (TicketItemId)
    /// </summary>
    [HttpPost("ticket/{ticketItemId:guid}/cancel")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CancelListingByTicket(
        [FromRoute] Guid ticketItemId,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var sellerId = Guid.Parse(userIdClaim);
        await _resaleTicketService.CancelListingByTicketItemIdAsync(sellerId, ticketItemId, cancellationToken);
        return Ok(new { Message = "Đã hủy niêm yết vé trên sàn Resale thành công. Vé đã được mở khóa và trở về ví vé của bạn!" });
    }

    /// <summary>
    /// Mua lại vé chuyển nhượng an toàn trên sàn Resale
    /// </summary>
    [HttpPost("{id:guid}/purchase")]
    [Authorize]
    [ProducesResponseType(typeof(PurchaseResaleTicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PurchaseResaleTicket(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var buyerId = Guid.Parse(userIdClaim);
        var result = await _resaleTicketService.PurchaseResaleTicketAsync(buyerId, id, cancellationToken);
        return Ok(result);
    }
}

