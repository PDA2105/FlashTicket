using System;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Payments;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/payments")]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    /// <summary>
    /// Khởi tạo URL chuyển hướng sang Cổng thanh toán VNPay Sandbox
    /// </summary>
    [HttpPost("create-url/{orderId:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreatePaymentUrl(
        [FromRoute] Guid orderId, 
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        
        // Lấy IP của client
        string clientIp = HttpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault() 
            ?? HttpContext.Connection.RemoteIpAddress?.ToString() 
            ?? "127.0.0.1";

        if (clientIp.Contains(','))
        {
            clientIp = clientIp.Split(',')[0].Trim();
        }

        var paymentUrl = await _paymentService.CreatePaymentUrlAsync(orderId, userId, clientIp, cancellationToken);
        return Ok(new { paymentUrl });
    }

    /// <summary>
    /// Webhook IPN (Instant Payment Notification) do chính máy chủ VNPay gọi ngầm sang Backend
    /// </summary>
    [HttpGet("vnpay-ipn")]
    [AllowAnonymous]
    public async Task<IActionResult> ProcessVnPayIpn(CancellationToken cancellationToken)
    {
        var queryDict = Request.Query.ToDictionary(k => k.Key, v => v.Value.ToString());
        var result = await _paymentService.ProcessVnPayIpnAsync(queryDict, cancellationToken);
        return Ok(new { RspCode = result.RspCode, Message = result.Message });
    }

    /// <summary>
    /// Lấy danh sách Vé Điện Tử đã được phát hành của đơn hàng
    /// </summary>
    [HttpGet("orders/{orderId:guid}/tickets")]
    [Authorize]
    [ProducesResponseType(typeof(List<IssuedTicketResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetIssuedTickets(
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

        var tickets = await _paymentService.GetIssuedTicketsByOrderIdAsync(orderId, userId, isAdmin, cancellationToken);
        return Ok(tickets);
    }
}
