using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using FluentValidation;
using FlashTicket.Application.Services;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/events")]
public class EventController : ControllerBase
{
    private readonly IEventService _eventService;

    public EventController(IEventService eventService)
    {
        _eventService = eventService;
    }

    // API xem danh sách sự kiện phân trang và lọc: Ai cũng có thể xem (Public API)
    [HttpGet]
    public async Task<IActionResult> GetEvents([FromQuery] EventQueryParameters parameters, CancellationToken cancellationToken)
    {
        var result = await _eventService.GetEventsAsync(parameters, cancellationToken);
        return Ok(result);
    }

    // API xem danh sách sự kiện xu hướng / bán chạy nhất: Public API
    [HttpGet("trending")]
    public async Task<IActionResult> GetTrendingEvents([FromQuery] int limit = 5, CancellationToken cancellationToken = default)
    {
        var result = await _eventService.GetTrendingEventsAsync(limit, cancellationToken);
        return Ok(result);
    }

    // API Tải lên hình ảnh Poster / Banner cho Sự kiện (Hỗ trợ mọi kích thước và định dạng ảnh)
    [HttpPost("upload-image")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadEventImage(
        IFormFile? file,
        [FromServices] Microsoft.AspNetCore.Hosting.IWebHostEnvironment environment,
        CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            throw new FlashTicket.Application.Exceptions.BadRequestException("Vui lòng chọn tập tin hình ảnh để tải lên.");
        }

        // Hỗ trợ ảnh kích thước tùy ý, dung lượng tối đa 10MB
        if (file.Length > 10 * 1024 * 1024)
        {
            throw new FlashTicket.Application.Exceptions.BadRequestException("Dung lượng tập tin ảnh không được vượt quá 10MB.");
        }

        var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".svg" };
        var fileExtension = System.IO.Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowedExtensions.Contains(fileExtension))
        {
            throw new FlashTicket.Application.Exceptions.BadRequestException("Định dạng ảnh không hợp lệ. Vui lòng chọn ảnh định dạng: .jpg, .jpeg, .png, .webp, .gif, .bmp, .svg.");
        }

        var webRoot = environment.WebRootPath ?? System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot");
        var uploadsFolder = System.IO.Path.Combine(webRoot, "uploads", "events");

        if (!System.IO.Directory.Exists(uploadsFolder))
        {
            System.IO.Directory.CreateDirectory(uploadsFolder);
        }

        var uniqueFileName = $"{Guid.NewGuid():N}{fileExtension}";
        var filePath = System.IO.Path.Combine(uploadsFolder, uniqueFileName);

        using (var stream = new System.IO.FileStream(filePath, System.IO.FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var request = HttpContext.Request;
        var baseUrl = $"{request.Scheme}://{request.Host}";
        var publicUrl = $"{baseUrl}/uploads/events/{uniqueFileName}";

        return Ok(new
        {
            Url = publicUrl,
            FileName = uniqueFileName,
            Size = file.Length,
            ContentType = file.ContentType
        });
    }

    // API xem chi tiết sự kiện kèm vé: Public API
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetEventById([FromRoute] Guid id, CancellationToken cancellationToken)
    {
        var result = await _eventService.GetEventByIdAsync(id, cancellationToken);
        return Ok(result);
    }

    // API tạo sự kiện kèm các loại vé khởi tạo: Chỉ Admin mới được phép gọi
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateEvent(
        [FromBody] CreateEventRequest request,
        [FromServices] IValidator<CreateEventRequest> validator,
        CancellationToken cancellationToken)
    {
        // Xác thực dữ liệu đầu vào sử dụng FluentValidation
        var validationResult = await validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var result = await _eventService.CreateEventAsync(request, cancellationToken);
        
        // Trả về HTTP 201 Created cùng link Get chi tiết của sự kiện vừa tạo
        return CreatedAtAction(nameof(GetEventById), new { id = result.Id }, new { Message = "Tạo sự kiện thành công!", Data = result });
    }
    // API cập nhật sự kiện: Chỉ Admin mới có quyền gọi
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateEvent(
        [FromRoute] Guid id,
        [FromBody] UpdateEventRequest request,
        [FromServices] IValidator<UpdateEventRequest> validator,
        CancellationToken cancellationToken)
    {
        // Xác thực đầu vào bằng FluentValidation
        var validationResult = await validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var result = await _eventService.UpdateEventAsync(id, request, cancellationToken);
        return Ok(new { Message = "Cập nhật sự kiện thành công!", Data = result });
    }

    // API xóa mềm sự kiện: Chỉ Admin mới có quyền gọi
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteEvent([FromRoute] Guid id, CancellationToken cancellationToken)
    {
        await _eventService.DeleteEventAsync(id, cancellationToken);
        return Ok(new { Message = "Xóa sự kiện thành công (Soft Delete)!" });
    }
}