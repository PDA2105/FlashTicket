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
}