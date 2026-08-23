using System;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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

    [HttpPost]
    [HttpPost("checkout")]
    [Authorize(Roles = "Customer")] // Chỉ tài khoản Customer mới có quyền đặt vé
    public async Task<IActionResult> CreateOrder(
        [FromBody] CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        // 1. Trích xuất UserId trực tiếp từ Claims Token (Đảm bảo an toàn thông tin)
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);

        // 2. Thực thi nghiệp vụ đặt vé
        var result = await _orderService.CreateOrderAsync(userId, request, cancellationToken);

        // 3. Trả về thông tin đơn hàng đã tạo thành công
        return CreatedAtAction(nameof(CreateOrder), new { id = result.OrderId }, result);
    }

    /// <summary>
    /// Endpoint Hủy đơn hàng và Hoàn trả tồn kho vé
    /// </summary>
    /// <param name="id">Mã định danh đơn hàng (Guid)</param>
    /// <param name="request">Chứa lý do hủy đơn</param>
    /// <param name="cancellationToken">Cancellation Token</param>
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
        // 1. Trích xuất UserId từ Claims Context
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdClaim))
        {
            return Unauthorized(new { Message = "Không tìm thấy thông tin người dùng trong Token." });
        }

        var userId = Guid.Parse(userIdClaim);
        var isAdmin = User.IsInRole("Admin");

        // 2. Gọi Service xử lý hủy đơn và hoàn trả tồn kho vé
        var response = await _orderService.CancelOrderAsync(id, userId, isAdmin, request, cancellationToken);

        // 3. Trả về kết quả 200 OK
        return Ok(response);
    }
}