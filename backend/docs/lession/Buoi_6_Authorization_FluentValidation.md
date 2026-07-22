# Buổi 6: Authorization & FluentValidation (Phân quyền Admin/User + Chặn dữ liệu rác)

## Chủ đề: Phân quyền (Authorization) & Kiểm soát dữ liệu đầu vào (Validation)

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn bước vào **Buổi 6**! Qua 5 buổi vừa rồi, bạn đã dựng nên một cái khung Backend cực kỳ chắc chắn. Hôm nay chúng ta sẽ khoác lên nó lớp giáp bảo vệ tiếp theo: **Phân quyền (Authorization)** và **Kiểm soát dữ liệu đầu vào (Validation)**.

Hôm qua ta đã sinh ra được JWT Token có chứa Role (`Admin` hoặc `Customer`). Nhưng Token đó hiện tại mới chỉ là cái "thẻ ra vào", chưa ai dùng nó để chặn xem User được đi tới đâu. Tối nay, ta sẽ cấp quyền thực sự cho cái thẻ đó.

---

## 🔑 Tư duy kiến trúc (Mental Model)

### 1. Phân quyền (Authorization)
Không cho phép `Customer` tự ý gọi API tạo Sự kiện (`Event`) hay tạo Vé (`Ticket`). Chỉ `Admin` mới có quyền này. Nếu `Customer` cố tình gửi Token của họ lên API tạo Event, hệ thống phải chặn ngay lập tức và trả về mã **HTTP 403 Forbidden**.

```
[Request từ Client] 
     │
     ├──> [Middleware: Authentication] ──> Token sai/Không có? ──> 401 Unauthorized (Dừng lại)
     │                                ──> Token đúng? ───────────> Giải mã lấy User Info & Role
     │
     └──> [Middleware: Authorization]  ──> Sai Role yêu cầu? ────> 403 Forbidden (Dừng lại)
                                      ──> Đúng Role yêu cầu? ───> Vào Controller xử lý
```

* **401 Unauthorized**: Bạn là ai? (Hệ thống không nhận diện được bạn, chưa đăng nhập hoặc token không hợp lệ/hết hạn).
* **403 Forbidden**: Bạn có danh tính rồi, nhưng bạn không có quyền thực hiện hành động này (Ví dụ: Customer cố truy cập API của Admin).

### 2. Kiểm soát dữ liệu đầu vào (FluentValidation)
Tránh việc viết hàng chục câu lệnh `if (dto.Price < 0)` chật chội, lộn xộn trong Controller. Chúng ta sẽ dùng thư viện **FluentValidation** ở tầng **Application** để định nghĩa bộ quy tắc riêng cho từng DTO. Dữ liệu rác (email sai định dạng, giá vé âm, ngày kết thúc trước ngày bắt đầu) sẽ bị chặn ngay từ vòng gửi xe trước khi đi sâu vào logic nghiệp vụ.

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ tác động lên 2 tầng: **FlashTicket.Application** (Viết bộ Validator cho các DTOs) và **FlashTicket.API** (Cấu hình phân quyền trên Controller & Exception Handling Middleware).

---

## ⏱️ Chặng 1: Cấu hình Authorization trên Controller (45 phút)

### Bước 1: Kiểm tra cấu hình Authorization trong Program.cs
Mở file [Program.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Program.cs) ở tầng API, đảm bảo đã đăng ký dịch vụ Authorization và Middleware được sắp xếp đúng thứ tự:

```csharp
// Đăng ký dịch vụ Authorization (Mặc định ASP.NET Core tự đăng ký khi gọi AddControllers, nhưng viết rõ ràng cho minh bạch)
builder.Services.AddAuthorization();

// ...

var app = builder.Build();

// ...

// LƯU Ý THỨ TỰ BẮT BUỘC: Authentication phải đứng TRƯỚC Authorization
app.UseAuthentication(); 
app.UseAuthorization();

app.MapControllers();
```

### Bước 2: Sử dụng thuộc tính [Authorize] bảo vệ Controller
Tạo hoặc mở một Controller cần bảo vệ (Ví dụ: Tạo mới [EventController.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Controllers/EventController.cs) hoặc [TicketController.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Controllers/TicketController.cs) tại tầng API) để cấu hình phân quyền:

* Sử dụng thuộc tính `[Authorize(Roles = "Admin")]` cho các API ghi dữ liệu nhạy cảm (Tạo, Sửa, Xóa).
* Sử dụng `[Authorize]` hoặc không dùng (Cho phép truy cập công khai) đối với API đọc dữ liệu (Xem danh sách Event, xem chi tiết).

*Ví dụ cấu trúc của EventController:*
```csharp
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
```

### Bước 3: Kiểm thử phân quyền bằng Postman
1. **Trường hợp 1 (Chưa đăng nhập)**: Không truyền Header Authorization gọi `POST /api/events` $\rightarrow$ Nhận về mã lỗi **401 Unauthorized**.
2. **Trường hợp 2 (Sai Role)**: Đăng nhập bằng tài khoản có Role là `Customer`, lấy Token gán vào Header `Authorization: Bearer <token>` gọi `POST /api/events` $\rightarrow$ Nhận về mã lỗi **403 Forbidden**.
3. **Trường hợp 3 (Đúng Role)**: Đăng nhập bằng tài khoản có Role là `Admin`, truyền Token hợp lệ gọi `POST /api/events` $\rightarrow$ Nhận về kết quả thành công **200 OK**.

---

## ⏱️ Chặng 2: Cài đặt và định nghĩa FluentValidation (75 phút)

### Bước 1: Cài đặt NuGet Package vào tầng Application
Di chuyển vào thư mục dự án `FlashTicket.Application` hoặc chạy lệnh NuGet CLI sau để cài đặt gói extension tự động đăng ký FluentValidation:

```powershell
dotnet add backend/FlashTicket.Application/FlashTicket.Application.csproj package FluentValidation.DependencyInjectionExtensions
```

### Bước 2: Tạo thư mục chứa các Validators
Tạo thư mục `Validators/` tại project **FlashTicket.Application** để chứa toàn bộ quy tắc kiểm tra dữ liệu.

### Bước 3: Định nghĩa các Request DTOs
Chúng ta cần các DTO để nhận dữ liệu từ client. Tạo hoặc cập nhật các DTO tại tầng **Application**:

*File [AuthDtos.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/AuthDtos.cs) (Đã có từ Buổi 5)*
```csharp
namespace FlashTicket.Application.Security;

public record RegisterRequest(string Name, string Email, string Password);
```

*File [EventDtos.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/EventDtos.cs) (Tạo mới)*
```csharp
namespace FlashTicket.Application.DTOs;

public record CreateEventRequest(string Title, string Description, string Location, DateTime StartTime, DateTime EndTime);
```

*File [TicketDtos.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/TicketDtos.cs) (Tạo mới)*
```csharp
namespace FlashTicket.Application.DTOs;

public record CreateTicketRequest(Guid EventId, string TicketType, decimal Price, int TotalQuantity);
```

### Bước 4: Viết các class Validator kế thừa AbstractValidator<T>

Tạo các file validator tương ứng trong thư mục `Validators/`:

#### 1. [RegisterRequestValidator.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Validators/RegisterRequestValidator.cs)
```csharp
using FluentValidation;
using FlashTicket.Application.Security;

namespace FlashTicket.Application.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email không được để trống.")
            .EmailAddress().WithMessage("Email không đúng định dạng.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Mật khẩu không được để trống.")
            .MinimumLength(6).WithMessage("Mật khẩu phải dài tối thiểu 6 ký tự.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên người dùng không được để trống.")
            .MaximumLength(100).WithMessage("Tên không được vượt quá 100 ký tự.");
    }
}
```

#### 2. [CreateEventRequestValidator.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Validators/CreateEventRequestValidator.cs)
```csharp
using FluentValidation;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Validators;

public class CreateEventRequestValidator : AbstractValidator<CreateEventRequest>
{
    public CreateEventRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Tiêu đề sự kiện không được để trống.")
            .MaximumLength(250).WithMessage("Tiêu đề không được vượt quá 250 ký tự.");

        RuleFor(x => x.Location)
            .NotEmpty().WithMessage("Địa điểm không được để trống.");

        RuleFor(x => x.StartTime)
            .NotEmpty().WithMessage("Thời gian bắt đầu không được để trống.")
            .Must(x => x > DateTime.UtcNow).WithMessage("Thời gian bắt đầu phải lớn hơn thời gian hiện tại.");

        RuleFor(x => x.EndTime)
            .NotEmpty().WithMessage("Thời gian kết thúc không được để trống.")
            .GreaterThan(x => x.StartTime).WithMessage("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.");
    }
}
```

#### 3. [CreateTicketRequestValidator.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Validators/CreateTicketRequestValidator.cs)
```csharp
using FluentValidation;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Validators;

public class CreateTicketRequestValidator : AbstractValidator<CreateTicketRequest>
{
    public CreateTicketRequestValidator()
    {
        RuleFor(x => x.EventId)
            .NotEmpty().WithMessage("Mã sự kiện (EventId) không được để trống.");

        RuleFor(x => x.TicketType)
            .NotEmpty().WithMessage("Loại vé không được để trống.");

        RuleFor(x => x.Price)
            .GreaterThan(0).WithMessage("Giá vé phải lớn hơn 0 VNĐ.");

        RuleFor(x => x.TotalQuantity)
            .GreaterThan(0).WithMessage("Số lượng vé phát hành phải lớn hơn 0.");
    }
}
```

---

## ⏱️ Chặng 3: Tích hợp Validation vào DI & Middleware (60 phút)

### Bước 1: Đăng ký tự động Validators trong Program.cs
Thay vì đăng ký từng Validator đơn lẻ bằng tay, chúng ta sẽ hướng dẫn DI Container quét toàn bộ Assembly (dự án Application) để tự động đăng ký tất cả các class kế thừa `AbstractValidator`.

Mở file [Program.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Program.cs) ở tầng API và thêm dòng đăng ký:

```csharp
using FluentValidation;
using FlashTicket.Application.Validators; // Import namespace chứa Validator

// Đăng ký tự động tất cả Validator nằm cùng Assembly với RegisterRequestValidator
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
```

### Bước 2: Tích hợp xử lý Validation Exception vào Middleware toàn hệ thống
Để Client nhận về lỗi Validation dưới dạng JSON sắc nét thay vì trả về trang lỗi HTML mặc định của IIS hoặc ném ra exception thô, chúng ta sẽ bắt lỗi `ValidationException` của FluentValidation trong **ExceptionHandlingMiddleware** (đã viết từ Buổi 4).

> [!NOTE]
> Mặc định, khi dữ liệu không hợp lệ, ta sẽ throw một `FluentValidation.ValidationException` chứa danh sách chi tiết các lỗi của từng trường. Middleware sẽ bắt lấy và định dạng lại thành mã lỗi **400 Bad Request**.

Mở file [ExceptionHandlingMiddleware.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Middlewares/ExceptionHandlingMiddleware.cs):
1. Import namespace: `using FluentValidation;`
2. Cập nhật phương thức xử lý lỗi `HandleExceptionAsync` để parse các trường bị lỗi.

*Code chỉnh sửa ExceptionHandlingMiddleware:*
```csharp
using System.Net;
using System.Text.Json;
using FlashTicket.Application.Exceptions;
using FluentValidation; // Cần thiết để nhận biết ValidationException

// ...

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        int statusCode;
        string message;
        object? errors = null; // Thêm biến chứa chi tiết lỗi validation

        switch (exception)
        {
            case ValidationException validationEx:
                statusCode = (int)HttpStatusCode.BadRequest; // 400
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
                statusCode = (int)HttpStatusCode.NotFound; // 404
                message = notFoundEx.Message;
                break;

            case BadRequestException badRequestEx:
                statusCode = (int)HttpStatusCode.BadRequest; // 400
                message = badRequestEx.Message;
                break;

            default:
                statusCode = (int)HttpStatusCode.InternalServerError; // 500
                message = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.";
                break;
        }

        // Cập nhật ErrorDetails để trả về kèm danh sách lỗi chi tiết nếu có
        var errorDetails = new ValidationErrorDetails
        {
            StatusCode = statusCode,
            Message = message,
            Errors = errors, // Danh sách lỗi chi tiết
            Timestamp = DateTime.UtcNow,
            DetailedMessage = _env.IsDevelopment() ? exception.ToString() : null
        };

        var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
        var jsonResponse = JsonSerializer.Serialize(errorDetails, options);

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = statusCode;

        await context.Response.WriteAsync(jsonResponse);
    }

// Định nghĩa DTO Response cho lỗi Validation
public class ValidationErrorDetails
{
    public int StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;
    public object? Errors { get; set; }
    public DateTime Timestamp { get; set; }
    public string? DetailedMessage { get; set; }
}
```

### Bước 3: Kích hoạt kiểm tra Validation trước Use Case (Controller)
Để Validator thực sự chạy, ta sẽ Inject `IValidator<T>` vào Controller và gọi phương thức validate. Nếu dữ liệu không hợp lệ, ta sẽ throw trực tiếp `ValidationException` để Middleware tự động bắt và trả về mã lỗi 400.

*Cập nhật hàm Đăng ký tại AuthController:*
```csharp
using FluentValidation; // Thêm namespace

// ...

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequest request,
        [FromServices] IValidator<RegisterRequest> validator) // Inject validator từ DI
    {
        // 1. Thực hiện validate dữ liệu đầu vào
        var validationResult = await validator.ValidateAsync(request);
        if (!validationResult.IsValid)
        {
            // Ném ra ValidationException của FluentValidation
            throw new ValidationException(validationResult.Errors);
        }

        // 2. Tiếp tục logic đăng ký tài khoản...
        // ...
    }
```

### Bước 4: Kiểm thử bằng Postman
1. **Dữ liệu hợp lệ**: Gửi Request đăng ký tài khoản với đầy đủ thông tin đúng định dạng $\rightarrow$ Nhận kết quả thành công **200 OK**.
2. **Dữ liệu không hợp lệ (Dữ liệu rác)**: Gửi Request với email không đúng định dạng (ví dụ: `duyanh`), mật khẩu quá ngắn (ví dụ: `12`), tên trống $\rightarrow$ Hệ thống lập tức chặn lại và trả về mã **400 Bad Request** với cấu trúc JSON chuẩn hóa:
```json
{
  "statusCode": 400,
  "message": "Dữ liệu đầu vào không hợp lệ.",
  "errors": {
    "Email": ["Email không đúng định dạng."],
    "Password": ["Mật khẩu phải dài tối thiểu 6 ký tự."],
    "Name": ["Tên người dùng không được để trống."]
  },
  "timestamp": "2026-07-22T12:00:00Z",
  "detailedMessage": null
}
```

---

## 🚨 LỜI KHUYÊN CỦA MENTOR (ĐỂ CODE SẠCH)

> [!IMPORTANT]
> **Bẫy 401 vs 403**: Hãy ghi nhớ sự khác biệt. 
> * **401 Unauthorized**: Bạn là kẻ vô danh, hệ thống không biết bạn là ai (Chưa đăng nhập, thiếu token, token giả).
> * **403 Forbidden**: Hệ thống biết bạn là ai rồi, nhưng bạn không đủ quyền hạn để làm việc này (Sai Role). Đừng bao giờ trả về 401 khi user đã đăng nhập nhưng sai quyền, và ngược lại.

> [!TIP]
> **Tự động hóa Validation bằng MediatR Pipeline Behavior (Nâng cao)**:
> Trong các dự án lớn, việc viết `validator.ValidateAsync(request)` trong từng Controller sẽ làm code bị lặp lại (boilerplate code). Ở các buổi sau, khi học về kiến trúc CQRS (Command Query Responsibility Segregation) và MediatR, chúng ta sẽ viết một **Validation Behavior** duy nhất để tự động bắt tất cả request đi qua và validate tự động trước khi vào Handlers, giúp Controller và Use Case sạch bóng code validation!

---

## 🎯 Checklist hoàn thành buổi học

- [ ] Mở rộng cấu hình Authorization trong `Program.cs` ở tầng API.
- [ ] Bảo vệ các endpoints nhạy cảm bằng thuộc tính `[Authorize(Roles = "Admin")]` và `[Authorize]`.
- [ ] Cài đặt gói NuGet `FluentValidation.DependencyInjectionExtensions` vào dự án Application.
- [ ] Định nghĩa các Request DTOs cho Event và Ticket tại tầng Application.
- [ ] Tạo thư mục `Validators/` và viết Validator cho các requests:
  - [ ] `RegisterRequestValidator.cs`
  - [ ] `CreateEventRequestValidator.cs`
  - [ ] `CreateTicketRequestValidator.cs`
- [ ] Đăng ký tự động scan Validators từ Assembly tầng Application trong `Program.cs`.
- [ ] Cập nhật `ExceptionHandlingMiddleware.cs` để bắt lỗi `ValidationException` và định dạng JSON lỗi chuẩn hóa trả về mã 400.
- [ ] Inject và gọi validate dữ liệu trong Controller, ném lỗi ra Middleware xử lý.
- [ ] Kiểm thử thành công các kịch bản bằng Postman (Nhận mã 403 khi sai Role, nhận mã 400 kèm chi tiết các lỗi khi gửi dữ liệu rác).

---

**Chúc các bạn hoàn thành xuất sắc buổi học số 6 về Phân quyền & FluentValidation!**
