# Buổi 4: Triển khai Global Exception Handling Middleware

## Chủ đề: Xử lý lỗi tập trung (Centralized Error Handling)

---

## 🎯 Mục tiêu buổi học

Hãy tưởng tượng hệ thống **FlashTicket** đi vào vận hành thực tế. Khi có hàng ngàn người truy cập, nếu code ở tầng **Infrastructure** hoặc **Application** bị lỗi (ví dụ: lỗi kết nối database, lỗi chia cho 0, hay lỗi logic ép kiểu), hệ thống sẽ ném ra một **Exception**.

Nếu bạn **không bắt (catch)** nó lại một cách thông minh:

| Vấn đề | Hậu quả |
|--------|---------|
| **Frontend bị crash** | Nhận về trang HTML thô báo lỗi 500 thay vì JSON sạch sẽ |
| **Security Leak** | Toàn bộ Stack Trace bị lộ ra ngoài — "mồi ngon" cho hacker |

> ✅ **Giải pháp của Architect**: Xây dựng một **Tấm lưới an toàn (Global Exception Handling Middleware)** bọc ở rìa ngoài cùng của API để **hứng trọn vẹn mọi lỗi** phát sinh.

---

## 🗺️ Sơ đồ luồng xử lý lỗi

```
HTTP Request
    │
    ▼
┌─────────────────────────────────────────────┐
│         ExceptionHandlingMiddleware          │  ← Tầng lưới bọc ngoài cùng
│  ┌───────────────────────────────────────┐  │
│  │  try { await _next(context); }        │  │
│  │                                       │  │
│  │  ┌─── Routing ─────────────────────┐  │  │
│  │  │  ┌─── Controller ────────────┐  │  │  │
│  │  │  │  Application / Domain     │  │  │  │
│  │  │  └───────────────────────────┘  │  │  │
│  │  └─────────────────────────────────┘  │  │
│  │                                       │  │
│  │  } catch (Exception ex) {             │  │
│  │      → Phân loại lỗi                  │  │
│  │      → Trả về JSON chuẩn hóa          │  │
│  │  }                                    │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
    │
    ▼
HTTP Response (JSON chuẩn hóa)
```

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay bạn sẽ làm việc chủ yếu ở **hai tầng**:

- `FlashTicket.Application` — định nghĩa chuẩn lỗi
- `FlashTicket.API` — viết Middleware

---

## ⏱️ Chặng 1: Định nghĩa Cấu trúc Lỗi & Custom Exceptions (45 phút)

### Mục tiêu

Hệ thống cần phân biệt được:

- **Client Error (4xx)**: Lỗi do người dùng nhập bậy — *người dùng chịu trách nhiệm*
- **Server Error (5xx)**: Lỗi do hệ thống sập — *hệ thống chịu trách nhiệm*

---

### Bước 1: Tạo cấu trúc thư mục

```
FlashTicket.Application
│
└── Exceptions/
    ├── ErrorDetails.cs
    ├── NotFoundException.cs
    └── BadRequestException.cs
```

---

### Bước 2: Tạo class `ErrorDetails` (Response chuẩn hóa)

Tạo file `ErrorDetails.cs` trong `FlashTicket.Application/Exceptions/`:

```csharp
namespace FlashTicket.Application.Exceptions;

public class ErrorDetails
{
    public int StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;

    /// <summary>
    /// Chỉ bật khi môi trường là Development.
    /// TUYỆT ĐỐI không trả về trường này ở Production.
    /// </summary>
    public string? DetailedMessage { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
```

> **Lưu ý thiết kế**: `DetailedMessage` chứa thông tin kỹ thuật chi tiết (Stack Trace).
> Trường này chỉ được điền khi chạy ở môi trường **Development** — ở **Production** luôn để `null`.

---

### Bước 3: Tạo `NotFoundException`

```csharp
namespace FlashTicket.Application.Exceptions;

/// <summary>
/// Ném ra khi không tìm thấy tài nguyên được yêu cầu.
/// Ví dụ: Tìm vé, tìm sự kiện không thấy → HTTP 404
/// </summary>
public class NotFoundException : Exception
{
    public NotFoundException(string message)
        : base(message)
    {
    }

    public NotFoundException(string name, object key)
        : base($"Entity '{name}' với key '{key}' không tìm thấy.")
    {
    }
}
```

---

### Bước 4: Tạo `BadRequestException`

```csharp
namespace FlashTicket.Application.Exceptions;

/// <summary>
/// Ném ra khi dữ liệu đầu vào không hợp lệ theo nghiệp vụ.
/// Ví dụ: Vé đã hết, ngày đặt vé không hợp lệ → HTTP 400
/// </summary>
public class BadRequestException : Exception
{
    public BadRequestException(string message)
        : base(message)
    {
    }
}
```

---

### 💡 Tư duy thiết kế: Tại sao tạo Custom Exception?

| Exception thuần C# | Custom Exception |
|---|---|
| `throw new Exception("Không tìm thấy")` | `throw new NotFoundException("Không tìm thấy")` |
| Middleware không phân biệt được loại lỗi | Middleware nhận diện ngay → gán đúng HTTP Status Code |
| Trả về 500 cho tất cả lỗi | Trả về 404 / 400 / 500 đúng ngữ cảnh |

---

## ⏱️ Chặng 2: Xây dựng Custom Middleware (75 phút)

### Bước 1: Tạo cấu trúc thư mục

```
FlashTicket.API
│
└── Middlewares/
    └── ExceptionHandlingMiddleware.cs
```

---

### Bước 2: Viết `ExceptionHandlingMiddleware`

```csharp
using System.Net;
using System.Text.Json;
using FlashTicket.Application.Exceptions;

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

        switch (exception)
        {
            case NotFoundException notFoundEx:
                statusCode = (int)HttpStatusCode.NotFound;       // 404
                message = notFoundEx.Message;
                break;

            case BadRequestException badRequestEx:
                statusCode = (int)HttpStatusCode.BadRequest;     // 400
                message = badRequestEx.Message;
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
```

---

### 🧠 Giải thích chi tiết từng phần

#### `InvokeAsync(HttpContext context)`

Đây là **trái tim** của mọi Middleware trong ASP.NET Core. ASP.NET sẽ tự động gọi hàm này khi có request đi qua.

```
Hàm này làm 2 việc:
1. await _next(context)  → "Truyền banh" cho component tiếp theo trong pipeline
2. catch (Exception ex)  → "Hứng banh" nếu có lỗi bắn ra từ bất kỳ đâu phía sau
```

#### Tại sao dùng `switch (exception)` thay vì `if-else`?

C# hỗ trợ **Pattern Matching** với `switch`. Viết thế này:

- Rõ ràng hơn, dễ mở rộng hơn khi thêm loại Exception mới
- Không cần cast kiểu thủ công như `ex is NotFoundException`

#### Tại sao inject `IWebHostEnvironment _env`?

Để kiểm tra môi trường đang chạy:
- Nếu là `Development` → trả `DetailedMessage` (Stack Trace) để debug
- Nếu là `Production` → để `null` để bảo mật

---

## ⏱️ Chặng 3: Đăng ký Middleware & Kiểm thử (60 phút)

### Bước 1: Đăng ký trong `Program.cs`

Mở file `FlashTicket.API/Program.cs`, thêm dòng này **trước** `app.MapControllers()`:

```csharp
// ✅ Đăng ký Global Exception Handling Middleware
// PHẢI đặt trước app.MapControllers() để bọc toàn bộ pipeline
app.UseMiddleware<ExceptionHandlingMiddleware>();

app.MapControllers();
```

> **⚠️ Lưu ý thứ tự**: Middleware trong ASP.NET Core chạy theo **thứ tự khai báo**.
> `ExceptionHandlingMiddleware` phải được đặt **đầu tiên** trong pipeline để bọc được tất cả các component phía sau.

---

### Bước 2: Viết endpoint test trong Controller

Tạo `CheckController.cs` trong `FlashTicket.API/Controllers/`:

```csharp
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
```

---

### Bước 3: Kiểm thử bằng Postman

#### Test Case 1 — `NotFoundException` (HTTP 404)

**Request**:
```
GET https://localhost:{port}/api/check/not-found
```

**Kết quả kỳ vọng**:
```json
{
    "statusCode": 404,
    "message": "Entity 'Sự kiện' với key '999' không tìm thấy.",
    "detailedMessage": "FlashTicket.Application.Exceptions.NotFoundException: ...",
    "timestamp": "2026-07-12T14:07:00Z"
}
```

---

#### Test Case 2 — `DivideByZeroException` (HTTP 500)

**Request**:
```
GET https://localhost:{port}/api/check/server-error
```

**Kết quả kỳ vọng**:
```json
{
    "statusCode": 500,
    "message": "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
    "detailedMessage": "System.DivideByZeroException: Attempted to divide by zero...",
    "timestamp": "2026-07-12T14:07:00Z"
}
```

> **Quan sát quan trọng**: `message` đã ẩn chi tiết lỗi hệ thống.
> `detailedMessage` chỉ hiện ở Development, ở Production sẽ là `null`.

---

#### Test Case 3 — `BadRequestException` (HTTP 400)

**Request**:
```
GET https://localhost:{port}/api/check/bad-request
```

**Kết quả kỳ vọng**:
```json
{
    "statusCode": 400,
    "message": "Vé cho sự kiện này đã bán hết.",
    "detailedMessage": "...",
    "timestamp": "2026-07-12T14:07:00Z"
}
```

---

## 🚨 Cảnh báo từ Mentor — Tránh bẫy kiến trúc

### Bẫy .NET 8: `IExceptionHandler` vs Custom Middleware

Từ **.NET 8**, Microsoft giới thiệu thêm cơ chế mới là `IExceptionHandler`. Tuy nhiên:

> Với tư cách là người học **kiến trúc hệ thống**, hãy tự tay viết **Custom Middleware truyền thống** trước để hiểu rõ **luồng HTTP Request pipeline** dịch chuyển ra sao trên RAM.
>
> Buổi sau ta nâng cấp sau.

### So sánh hai cách tiếp cận

| Tiêu chí | Custom Middleware | `IExceptionHandler` (.NET 8+) |
|---|---|---|
| **Kiểm soát pipeline** | Hoàn toàn | Hạn chế hơn |
| **Độ tường minh** | Cao — hiểu rõ từng bước | Thấp hơn — framework làm thay |
| **Phù hợp để học** | ✅ Tốt hơn | ❌ Che giấu cơ chế |
| **Production** | Tốt | Cũng tốt |

### Bẫy về thứ tự Middleware

```csharp
// ❌ SAI — Middleware không bọc được các lỗi từ routing
app.MapControllers();
app.UseMiddleware<ExceptionHandlingMiddleware>(); // Đặt SAU → vô dụng

// ✅ ĐÚNG — Middleware bọc toàn bộ pipeline phía sau
app.UseMiddleware<ExceptionHandlingMiddleware>(); // Đặt TRƯỚC
app.MapControllers();
```

---

## ✅ Kết quả cần đạt sau buổi học

Sau khi hoàn thành Buổi 4, bạn phải có:

- `ErrorDetails.cs` — class chuẩn hóa response lỗi với đủ 4 trường.
- `NotFoundException.cs` — Custom Exception đại diện lỗi nghiệp vụ 404.
- `BadRequestException.cs` — Custom Exception đại diện lỗi nghiệp vụ 400.
- `ExceptionHandlingMiddleware.cs` — Middleware bọc toàn bộ API pipeline.
- `Program.cs` — Đã đăng ký Middleware đúng vị trí.
- Postman test 3 endpoint và nhận đúng JSON format mong đợi.
- Hiểu rõ tại sao đặt Middleware trước `MapControllers()`.

---

## 🎯 Checklist hoàn thành

### Chặng 1 — Custom Exceptions

- [ ] Tạo thư mục `FlashTicket.Application/Exceptions/`
- [ ] Tạo `ErrorDetails.cs` với 4 trường: `StatusCode`, `Message`, `DetailedMessage`, `Timestamp`
- [ ] Tạo `NotFoundException.cs` kế thừa `Exception`
- [ ] Tạo `BadRequestException.cs` kế thừa `Exception`

### Chặng 2 — Middleware

- [ ] Tạo thư mục `FlashTicket.API/Middlewares/`
- [ ] Tạo `ExceptionHandlingMiddleware.cs`
- [ ] Implement `InvokeAsync(HttpContext context)` với `try-catch`
- [ ] Phân loại Exception bằng `switch` pattern matching
- [ ] Ghi JSON response chuẩn hóa vào `context.Response`
- [ ] Inject `IWebHostEnvironment` để ẩn `DetailedMessage` ở Production

### Chặng 3 — Tích hợp & Test

- [ ] Đăng ký `app.UseMiddleware<ExceptionHandlingMiddleware>()` trong `Program.cs`
- [ ] Đặt dòng trên TRƯỚC `app.MapControllers()`
- [ ] Tạo 3 endpoint test trong Controller
- [ ] Postman test `/not-found` → nhận HTTP 404 JSON
- [ ] Postman test `/server-error` → nhận HTTP 500 JSON (message ẩn)
- [ ] Postman test `/bad-request` → nhận HTTP 400 JSON
- [ ] Xác nhận `detailedMessage` hiển thị khi `ASPNETCORE_ENVIRONMENT=Development`

---

**Kết thúc Buổi 4 – Triển khai Global Exception Handling Middleware**
