using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/events")]
public class EventController : ControllerBase
{
    // API xem danh sách sự kiện: Ai cũng có thể xem (Public API)
    [HttpGet]
    public IActionResult GetEvents()
    {
        return Ok(new[] { 
            new { Id = Guid.NewGuid(), Title = "Sơn Tùng M-TP Concert", Location = "Hà Nội" } 
        });
    }

    // API tạo sự kiện: Chỉ tài khoản có Role "Admin" mới được phép gọi
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public IActionResult CreateEvent([FromBody] CreateEventRequest request)
    {
        return Ok(new { Message = "Tạo sự kiện thành công!", Title = request.Title });
    }
}

// Định nghĩa tạm DTO tại đây hoặc sử dụng file DTOs riêng
public record CreateEventRequest(string Title, string Description, string Location, DateTime StartTime, DateTime EndTime);