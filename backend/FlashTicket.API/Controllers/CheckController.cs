using Microsoft.AspNetCore.Mvc;
using FlashTicket.Domain.Entities; // Tham chiếu đến tận lớp Domain
using FlashTicket.Application.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CheckController : ControllerBase
{
    // Test Case 1: Kích hoạt NotFoundException → Kỳ vọng nhận về HTTP 404
    [HttpGet("not-found")]
    public IActionResult TestNotFound()
    {
        throw new NotFoundException("Sự kiện", 999);
    }

    // Test Case 2: Kích hoạt lỗi hệ thống (DivideByZeroException) → Kỳ vọng nhận về HTTP 500
    [HttpGet("server-error")]
    public IActionResult TestServerError()
    {
        int x = 0;
        int result = 10 / x; // ← Chủ động tạo lỗi hệ thống
        return Ok(result);
    }

    // Test Case 3 (Bonus): Kích hoạt BadRequestException → Kỳ vọng nhận về HTTP 400
    [HttpGet("bad-request")]
    public IActionResult TestBadRequest()
    {
        throw new BadRequestException("Vé cho sự kiện này đã bán hết.");
    }
}