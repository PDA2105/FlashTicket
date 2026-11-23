using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Exceptions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/upload")]
[Authorize(Roles = "Admin")]
public class UploadController : ControllerBase
{
    private readonly IWebHostEnvironment _environment;
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp" };

    public UploadController(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    /// <summary>
    /// API Tải lên hình ảnh Poster / Banner cho Sự kiện (Dành riêng cho Admin)
    /// </summary>
    [HttpPost("image")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadImage(IFormFile? file, CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            throw new BadRequestException("Vui lòng chọn một tập tin hình ảnh để tải lên.");
        }

        // 1. Kiểm tra dung lượng tối đa (5MB)
        if (file.Length > 5 * 1024 * 1024)
        {
            throw new BadRequestException("Dung lượng tập tin ảnh không được vượt quá 5MB.");
        }

        // 2. Kiểm tra phần mở rộng file (Extension)
        var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(fileExtension))
        {
            throw new BadRequestException("Định dạng ảnh không hợp lệ. Hệ thống chỉ hỗ trợ các định dạng: .jpg, .jpeg, .png, .webp.");
        }

        // 3. Chuẩn bị thư mục lưu trữ trong wwwroot/uploads/events
        var webRoot = _environment.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
        var uploadsFolder = Path.Combine(webRoot, "uploads", "events");

        if (!Directory.Exists(uploadsFolder))
        {
            Directory.CreateDirectory(uploadsFolder);
        }

        // 4. Đặt tên file duy nhất bằng GUID tránh trùng lặp hoặc ghi đè
        var uniqueFileName = $"{Guid.NewGuid():N}{fileExtension}";
        var filePath = Path.Combine(uploadsFolder, uniqueFileName);

        // 5. Lưu file bất đồng bộ
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        // 6. Xây dựng đường dẫn URL công khai trả về cho Client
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
}

