using System;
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
[Route("api/[controller]")]
public class TicketsController : ControllerBase
{
    private readonly ITicketService _ticketService;

    public TicketsController(ITicketService ticketService)
    {
        _ticketService = ticketService;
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
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var currentUserId = Guid.Parse(userIdClaim);

        var result = await _ticketService.TransferTicketAsync(currentUserId, request, cancellationToken);
        return Ok(result);
    }
}
