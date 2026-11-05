using System;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using FlashTicket.Application.Common.Models;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.Services;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    /// <summary>
    /// Endpoint xem lịch sử đơn hàng của người dùng có hỗ trợ phân trang và sắp xếp động
    /// </summary>
    [HttpGet("my-orders")]
    [Authorize]
    [ProducesResponseType(typeof(PagedResult<OrderResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMyOrders(
        [FromQuery] PaginationParams paginationParams,
        [FromQuery] string? sortBy,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var result = await _orderService.GetMyOrdersAsync(userId, paginationParams, sortBy, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Endpoint xem chi tiết một đơn hàng theo ID
    /// </summary>
    [HttpGet("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOrderById(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var isAdmin = User.IsInRole("Admin");

        var result = await _orderService.GetOrderByIdAsync(id, userId, isAdmin, cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [HttpPost("checkout")]
    [Authorize(Roles = "Customer")] // Chỉ tài khoản Customer mới có quyền đặt vé
    public async Task<IActionResult> CreateOrder(
        [FromBody] CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var result = await _orderService.CreateOrderAsync(userId, request, cancellationToken);
        return CreatedAtAction(nameof(GetOrderById), new { id = result.OrderId }, result);
    }

    /// <summary>
    /// Endpoint Hủy đơn hàng và Hoàn trả tồn kho vé
    /// </summary>
    [HttpPost("{id:guid}/cancel")]
    [Authorize]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CancelOrder(
        Guid id, 
        [FromBody] CancelOrderRequest request, 
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var isAdmin = User.IsInRole("Admin");

        var response = await _orderService.CancelOrderAsync(id, userId, isAdmin, request, cancellationToken);
        return Ok(response);
    }

    /// <summary>
    /// Endpoint Xác nhận thanh toán đơn hàng (Chuyển trạng thái sang Paid)
    /// </summary>
    [HttpPost("{id:guid}/pay")]
    [Authorize]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ProcessPayment(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var isAdmin = User.IsInRole("Admin");

        var response = await _orderService.ProcessPaymentAsync(id, userId, isAdmin, cancellationToken);
        return Ok(response);
    }
}