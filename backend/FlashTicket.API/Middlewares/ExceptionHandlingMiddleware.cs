using System.Net;
using System.Text.Json;
using FlashTicket.Application.Exceptions;
using FluentValidation; // Cần thiết để nhận biết ValidationException

namespace FlashTicket.API.Middlewares;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private readonly IWebHostEnvironment _env;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger,
        IWebHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            // Chuyển tiếp request đến component tiếp theo trong pipeline
            await _next(context);
        }
        catch (Exception ex)
        {
            // Ghi log lỗi để theo dõi ở phía Server (không lộ ra ngoài)
            _logger.LogError(ex, "Đã xảy ra lỗi không mong muốn: {Message}", ex.Message);

            // Xử lý và trả về response chuẩn hóa
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        // --- Bước 1: Phân loại Exception → xác định Status Code và Message ---
        int statusCode;
        string message;
        object? errors = null;

        switch (exception)
        {
            case ValidationException validationEx:
                statusCode = (int)HttpStatusCode.BadRequest;     // 400
                message = "Dữ liệu đầu vào không hợp lệ.";
                // Gom danh sách lỗi dưới dạng: { "Tên_trường": ["Thông báo lỗi 1", "Thông báo lỗi 2"] }
                errors = validationEx.Errors
                    .GroupBy(e => e.PropertyName)
                    .ToDictionary(
                        g => g.Key,
                        g => g.Select(e => e.ErrorMessage).ToArray()
                    );
                break;

            case NotFoundException notFoundEx:
                statusCode = (int)HttpStatusCode.NotFound;       // 404
                message = notFoundEx.Message;
                break;

            case BadRequestException badRequestEx:
                statusCode = (int)HttpStatusCode.BadRequest;     // 400
                message = badRequestEx.Message;
                break;

            case ForbiddenException forbiddenEx:
                statusCode = (int)HttpStatusCode.Forbidden;      // 403
                message = forbiddenEx.Message;
                break;

            case UnauthorizedException unauthorizedEx:
                statusCode = (int)HttpStatusCode.Unauthorized;   // 401
                message = unauthorizedEx.Message;
                break;

            case TooManyRequestsException tooManyRequestsEx:
                statusCode = (int)HttpStatusCode.TooManyRequests; // 429
                message = tooManyRequestsEx.Message;
                break;

            case InvalidOperationException invalidOpEx:
                statusCode = (int)HttpStatusCode.BadRequest;     // 400
                message = invalidOpEx.Message;
                break;

            default:
                // Lỗi hệ thống không xác định → 500
                // KHÔNG lộ message gốc ra ngoài Production
                statusCode = (int)HttpStatusCode.InternalServerError;
                message = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.";
                break;
        }

        // --- Bước 2: Xây dựng ErrorDetails ---
        var errorDetails = new ErrorDetails
        {
            StatusCode = statusCode,
            Message = message,
            Errors = errors,
            Timestamp = DateTime.UtcNow,
            // DetailedMessage chỉ điền khi đang ở môi trường Development
            DetailedMessage = _env.IsDevelopment() ? exception.ToString() : null
        };

        // --- Bước 3: Serialize sang JSON và ghi vào HTTP Response ---
        var options = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        var jsonResponse = JsonSerializer.Serialize(errorDetails, options);

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = statusCode;

        await context.Response.WriteAsync(jsonResponse);
    }
}