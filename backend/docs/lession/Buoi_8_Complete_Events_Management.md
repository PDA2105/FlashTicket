# Buổi 8: Complete Events Management (Full CRUD Events) & Advanced Dynamic Search/Filtering

## Chủ đề: Hoàn thiện CRUD API Sự kiện, Triển khai Soft Delete, Bảo vệ tính toàn vẹn dữ liệu khi Cập nhật & Nâng cấp Search/Filtering động

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn đến với **Buổi 8**! Ở buổi học trước (Buổi 7), chúng ta đã hoàn thành các nghiệp vụ cơ bản: tạo sự kiện kèm các loại vé (Create Event) và xem chi tiết sự kiện / phân trang đơn giản. 

Tối nay, chúng ta sẽ hoàn thiện 100% cụm API nghiệp vụ cho Sự kiện bao gồm hai mảng cực kỳ quan trọng trong thực tế:
1. **Quản trị vòng đời Sự kiện**: Xây dựng cơ chế **Soft Delete (Xóa mềm)** để bảo vệ dữ liệu lịch sử và đảm bảo **Update Event Integrity** (kiểm soát việc thay đổi thông tin nhạy cảm của sự kiện khi đã bán vé).
2. **Nâng cấp Bộ máy Tìm kiếm & Lọc động (Advanced Dynamic Search & Filtering)**: Cho phép người dùng tìm kiếm đa tiêu chí như khoảng giá vé (MinPrice/MaxPrice), khoảng thời gian diễn ra, từ khóa tìm kiếm nâng cao và sắp xếp linh hoạt dưới Database.

---

## 🔑 Tư duy kiến trúc (Mental Model)

### 1. Cơ chế Soft Delete (Xóa mềm) & EF Core Global Query Filter

Trong các hệ thống thương mại điện tử hoặc bán vé (Ticketing), dữ liệu có tính liên kết chặt chẽ. Khi Admin xóa một sự kiện, chúng ta **tuyệt đối không dùng lệnh `DELETE FROM Events`** dưới Database (Hard Delete). Việc xóa vật lý sẽ dẫn đến lỗi Integrity Constraint (khóa ngoại) nếu sự kiện đó đã có vé hoặc đơn hàng liên quan, hoặc tệ hơn là làm mất lịch sử báo cáo tài chính.

Giải pháp là áp dụng **Soft Delete (Xóa mềm)** bằng cách thêm cờ `IsDeleted` vào thực thể `Event`. Đồng thời, cấu hình **Global Query Filter** trong `DbContext` để EF Core tự động chèn thêm điều kiện `WHERE IsDeleted = 0` vào mọi truy vấn SELECT mà lập trình viên không cần viết thủ công.

```text
Client GET /api/events
      │
      ▼
[API Controller] ──> [EventRepository] (SELECT * FROM Events)
                                              │
                                              ▼ (EF Core Global Query Filter tự chèn)
                                       [SQL Query Generated]
                                       SELECT ... FROM Events WHERE IsDeleted = 0
```

> [!NOTE]
> Khi cần truy vấn bao gồm cả các bản ghi đã xóa (ví dụ: màn hình khôi phục dữ liệu của Admin), ta sử dụng phương thức `.IgnoreQueryFilters()` của EF Core để vô hiệu hóa bộ lọc tự động này.

---

### 2. Bảo vệ tính toàn vẹn khi Cập nhật (Update Event Integrity)

Khi Admin cập nhật thông tin sự kiện, chúng ta phải áp dụng các quy tắc ràng buộc chặt chẽ tùy thuộc vào trạng thái hiện tại của sự kiện đó:
- **Sự kiện đã diễn ra**: Tuyệt đối không cho phép cập nhật bất kỳ thông tin nào (vì dữ liệu lịch sử cần được đóng băng).
- **Sự kiện đã mở bán vé & có khách đặt chỗ**: Không cho phép thay đổi các thông tin nhạy cảm như **Thời gian bắt đầu (`StartTime`)** và **Thời gian kết thúc (`EndTime`)** nhằm tránh gây xung đột lịch trình của khách hàng và ảnh hưởng tới hệ thống kiểm soát vé ra vào.

```text
Admin Request (Cập nhật Event)
      │
      ▼
Tìm kiếm Sự kiện trong DB ──(Không tìm thấy)──> Ném NotFoundException (404)
      │
      ▼ (Tìm thấy)
Kiểm tra trạng thái Sự kiện:
├── Đã diễn ra? (StartTime <= Now) ───────────────> Ném BadRequestException (400)
└── Đã có vé bán ra? (AvailableQty < TotalQty) ───> Không cho đổi StartTime ─> Ném BadRequestException (400)
      │
      ▼ (Hợp lệ)
Thực hiện cập nhật & SaveChangesAsync
```

---

### 3. Bộ lọc động đa tiêu chí (Dynamic Filter Engine)

Chúng ta sẽ nâng cấp API lấy danh sách sự kiện để phục vụ bộ lọc tìm kiếm nâng cao ở trang chủ phía Frontend. Thay vì lọc đơn giản, câu lệnh SQL sẽ được dựng động dựa trên các tham số truyền vào:

```text
Client Request (?searchTerm=Show nhạc&minPrice=100000&sortBy=price_asc)
      │
      ▼
[BuildEventFilterQuery Extension] 
 ├── SearchTerm ──> Lọc Title, Description, Location (LIKE '%searchTerm%')
 ├── Date Range  ──> StartTime >= FromDate AND StartTime <= ToDate
 ├── Price Range ──> Tickets.Any(Price >= MinPrice AND Price <= MaxPrice)
 └── OrderBy     ──> Sắp xếp theo StartTime, CreatedAt hoặc Giá vé thấp nhất (Tickets.Min(Price))
```

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ làm việc trên cả 3 tầng: **Domain/Infrastructure**, **Application**, và **API**.

---

## ⏱️ Chặng 1: Nâng cấp Search & Filtering Query Engine (60 phút)

### Bước 1: Thêm cờ Soft Delete vào Domain Entity `Event`
Mở file [Event.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Domain/Entities/Event.cs) và bổ sung thuộc tính `IsDeleted`:
```csharp
public bool IsDeleted { get; set; } = false;
```

### Bước 2: Cập nhật DTO `EventQueryParameters`
Mở file [EventQueryParameters.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/Events/EventQueryParameters.cs). Thay thế và cập nhật thêm các bộ lọc mới:
```csharp
using System;

namespace FlashTicket.Application.DTOs.Events;

public class EventQueryParameters
{
    public string? SearchTerm { get; set; }
    
    // Đổi tên từ StartDate/EndDate thành FromDate/ToDate để rõ nghĩa khoảng thời gian lọc
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    
    // Thêm lọc theo giá vé
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    
    // SortBy: hỗ trợ các định dạng "createdat_desc", "startdate_asc", "price_asc", "price_desc"
    public string? SortBy { get; set; } = "startdate_asc";
    
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
```

### Bước 3: Viết Extension Method `BuildEventFilterQuery`
Tạo một file class tiện ích `EventQueryExtensions.cs` tại tầng Infrastructure (trong thư mục `Extensions/`) hoặc Application để build câu query động.

> [!TIP]
> Sử dụng Extension Method giúp tách biệt logic build câu lệnh SQL động ra khỏi Repository, giúp code sạch sẽ và dễ viết Unit Test hơn.

```csharp
using System;
using System.Linq;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Extensions;

public static class EventQueryExtensions
{
    public static IQueryable<Event> BuildEventFilterQuery(
        this IQueryable<Event> query, 
        EventQueryParameters parameters)
    {
        // 1. Tìm kiếm theo từ khóa (SearchTerm)
        if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
        {
            var term = parameters.SearchTerm.Trim().ToLower();
            query = query.Where(e => e.Title.ToLower().Contains(term) || 
                                     e.Description.ToLower().Contains(term) || 
                                     e.Location.ToLower().Contains(term));
        }

        // 2. Lọc theo khoảng thời gian diễn ra (FromDate & ToDate)
        if (parameters.FromDate.HasValue)
        {
            query = query.Where(e => e.StartTime >= parameters.FromDate.Value);
        }
        if (parameters.ToDate.HasValue)
        {
            query = query.Where(e => e.StartTime <= parameters.ToDate.Value);
        }

        // 3. Lọc theo khoảng giá vé (MinPrice & MaxPrice)
        // Tìm các sự kiện có ít nhất một loại vé thoả mãn khoảng giá
        if (parameters.MinPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price >= parameters.MinPrice.Value));
        }
        if (parameters.MaxPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price <= parameters.MaxPrice.Value));
        }

        // 4. Sắp xếp động (SortBy)
        if (!string.IsNullOrWhiteSpace(parameters.SortBy))
        {
            query = parameters.SortBy.ToLower().Trim() switch
            {
                "createdat_desc" => query.OrderByDescending(e => e.CreatedAt),
                "createdat_asc"  => query.OrderBy(e => e.CreatedAt),
                "startdate_desc" => query.OrderByDescending(e => e.StartTime),
                "startdate_asc"  => query.OrderBy(e => e.StartTime),
                // Sắp xếp theo giá vé rẻ nhất của sự kiện
                "price_asc"      => query.OrderBy(e => e.Tickets.Min(t => t.Price)),
                "price_desc"     => query.OrderByDescending(e => e.Tickets.Min(t => t.Price)),
                _                => query.OrderBy(e => e.StartTime) // Default
            };
        }
        else
        {
            query = query.OrderBy(e => e.StartTime);
        }

        return query;
    }
}
```

### Bước 4: Áp dụng vào `EventRepository`
Mở [EventRepository.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Infrastructure/Repositories/EventRepository.cs), cập nhật lại phương thức `GetEventsPagedAsync` để sử dụng extension method vừa viết:
```csharp
public async Task<PagedResult<Event>> GetEventsPagedAsync(EventQueryParameters parameters, CancellationToken cancellationToken = default)
{
    // Bắt đầu từ Query gốc, sử dụng AsNoTracking để tối ưu performance cho API Read-Only
    var query = _dbSet.AsNoTracking().AsQueryable();

    // Áp dụng bộ lọc động
    query = query.BuildEventFilterQuery(parameters);

    // Phân trang và thực thi SQL dưới DB
    return await query.ToPagedListAsync(parameters.PageIndex, parameters.PageSize, cancellationToken);
}
```

---

## ⏱️ Chi tiết Chặng 2: Triển khai API Update & Soft Delete (60 phút)

### Bước 1: Tạo DTO `UpdateEventRequest.cs`
Tạo file `UpdateEventRequest.cs` trong thư mục `FlashTicket.Application/DTOs/Events/`:
```csharp
using System;

namespace FlashTicket.Application.DTOs.Events;

public class UpdateEventRequest
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
}
```

### Bước 2: Tạo Validator `UpdateEventRequestValidator.cs`
Tạo file `UpdateEventRequestValidator.cs` kế thừa `AbstractValidator<UpdateEventRequest>` sử dụng FluentValidation:
```csharp
using System;
using FluentValidation;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.Application.Validators.Events;

public class UpdateEventRequestValidator : AbstractValidator<UpdateEventRequest>
{
    public UpdateEventRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Tiêu đề sự kiện không được để trống.")
            .MaximumLength(250).WithMessage("Tiêu đề không được vượt quá 250 ký tự.");

        RuleFor(x => x.Location)
            .NotEmpty().WithMessage("Địa điểm diễn ra không được để trống.")
            .MaximumLength(500).WithMessage("Địa điểm không được vượt quá 500 ký tự.");

        RuleFor(x => x.Description)
            .MaximumLength(1000).WithMessage("Mô tả không được vượt quá 1000 ký tự.");

        RuleFor(x => x.StartTime)
            .NotEmpty().WithMessage("Thời gian bắt đầu không được để trống.")
            .GreaterThan(DateTime.UtcNow).WithMessage("Thời gian bắt đầu phải lớn hơn thời gian hiện tại.");

        RuleFor(x => x.EndTime)
            .NotEmpty().WithMessage("Thời gian kết thúc không được để trống.")
            .GreaterThan(x => x.StartTime).WithMessage("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.");
    }
}
```

### Bước 3: Cấu hình Global Query Filter trong DbContext
Mở [FlashTicketDbContext.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Infrastructure/FlashTicketDbContext.cs), tìm đến cấu hình thực thể `Event` tại hàm `OnModelCreating` và thêm dòng cấu hình sau:
```csharp
modelBuilder.Entity<Event>(entity =>
{
    entity.ToTable("Events");
    entity.HasKey(e => e.Id);

    // Cấu hình Global Query Filter loại bỏ các record đã xóa mềm (IsDeleted = true)
    entity.HasQueryFilter(e => !e.IsDeleted);

    entity.Property(e => e.Title).IsRequired().HasMaxLength(250);
    // ... giữ nguyên cấu hình cũ ...
});
```

### Bước 4: Khai báo và Triển khai nghiệp vụ trong `IEventService` & `EventService`
Mở [IEventService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/IEventService.cs) và bổ sung 2 phương thức:
```csharp
Task<EventResponse> UpdateEventAsync(Guid id, UpdateEventRequest request, CancellationToken cancellationToken = default);
Task DeleteEventAsync(Guid id, CancellationToken cancellationToken = default);
```

Mở [EventService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/EventService.cs) và implement logic nghiệp vụ:
```csharp
public async Task<EventResponse> UpdateEventAsync(Guid id, UpdateEventRequest request, CancellationToken cancellationToken = default)
{
    // 1. Kiểm tra sự tồn tại (bao gồm cả Tickets để phục vụ logic nghiệp vụ)
    var existingEvent = await _unitOfWork.Events.GetByIdWithTicketsAsync(id, cancellationToken);
    if (existingEvent == null)
    {
        // Ném NotFoundException để Global Exception Middleware tự bóc tách thành HTTP 404
        throw new NotFoundException("Event", id);
    }

    var utcNow = _timeProvider.GetUtcNow().UtcDateTime;

    // 2. RÀNG BUỘC NGHIỆP VỤ 1: Nếu sự kiện đã diễn ra -> Không cho cập nhật
    if (existingEvent.StartTime <= utcNow)
    {
        throw new BadRequestException("Không thể cập nhật sự kiện đã hoặc đang diễn ra.");
    }

    // 3. RÀNG BUỘC NGHIỆP VỤ 2: Nếu có thay đổi thời gian bắt đầu
    if (existingEvent.StartTime != request.StartTime)
    {
        // Kiểm tra xem đã có vé nào được bán ra chưa (AvailableQuantity < TotalQuantity)
        bool hasTicketsSold = existingEvent.Tickets.Any(t => t.AvailableQuantity < t.TotalQuantity);
        if (hasTicketsSold)
        {
            throw new BadRequestException("Không thể thay đổi thời gian diễn ra của sự kiện khi đã có vé được bán ra.");
        }
    }

    // 4. Tiến hành gán cập nhật thông tin
    existingEvent.Title = request.Title;
    existingEvent.Description = request.Description;
    existingEvent.Location = request.Location;
    existingEvent.StartTime = request.StartTime;
    existingEvent.EndTime = request.EndTime;

    _unitOfWork.Events.Update(existingEvent);
    await _unitOfWork.SaveChangesAsync(cancellationToken);

    return _mapper.Map<EventResponse>(existingEvent);
}

public async Task DeleteEventAsync(Guid id, CancellationToken cancellationToken = default)
{
    // 1. Kiểm tra tồn tại
    var existingEvent = await _unitOfWork.Events.GetByIdWithTicketsAsync(id, cancellationToken);
    if (existingEvent == null)
    {
        throw new NotFoundException("Event", id);
    }

    // 2. RÀNG BUỘC NGHIỆP VỤ: Không cho xóa sự kiện đã bán được vé hoặc đã diễn ra
    if (existingEvent.Tickets.Any(t => t.AvailableQuantity < t.TotalQuantity))
    {
        throw new BadRequestException("Không thể xóa sự kiện đã bán được vé. Hãy cân nhắc dời lịch hoặc hủy vé trước.");
    }

    // 3. Thực hiện Soft Delete
    existingEvent.IsDeleted = true;

    _unitOfWork.Events.Update(existingEvent);
    await _unitOfWork.SaveChangesAsync(cancellationToken);
}
```

---

## ⏱️ Chặng 3: Hoàn thiện Endpoints trong EventsController (60 phút)

### Bước 1: Cập nhật Controller và định tuyến API
Mở [EventController.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Controllers/EventController.cs) và bổ sung 2 API Put & Delete dành cho Admin:

```csharp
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
```

### Bước 2: Tạo Migration mới cho Database
Để cột `IsDeleted` có hiệu lực dưới Database, mở Package Manager Console (hoặc Command Line tại root dự án) và thực thi các câu lệnh sau:

```powershell
# Di chuyển lệnh chạy ở Project Infrastructure
dotnet ef migrations add AddSoftDeleteToEvent --project FlashTicket.Infrastructure --startup-project FlashTicket.API

# Cập nhật Database
dotnet ef database update --project FlashTicket.Infrastructure --startup-project FlashTicket.API
```

### Bước 3: Đăng ký Validator mới vào DI Container
Đảm bảo bạn đã đăng ký `UpdateEventRequestValidator` tại lớp khởi tạo dịch vụ (thường cấu hình tự động nếu dùng `AddValidatorsFromAssembly` trong `Program.cs` hoặc cấu hình thủ công).

---

## 🧪 Kịch bản kiểm thử (Postman Testing)

Sau khi hoàn thành code và Migration DB thành công, thực hiện chạy ứng dụng và chuẩn bị Postman để test:

### 1. Test Xóa mềm (Soft Delete)
- **Bước 1**: Đăng nhập với quyền `Admin` để lấy Access Token JWT.
- **Bước 2**: Gọi API `GET /api/events` để lấy ID của một sự kiện mẫu (Ví dụ: `EVENT_ID_001`).
- **Bước 3**: Gọi API `DELETE /api/events/{EVENT_ID_001}` (gửi kèm Token Admin ở header). Nhận kết quả `200 OK - Xóa sự kiện thành công`.
- **Bước 4**: Gọi lại API `GET /api/events`. Xác nhận rằng sự kiện vừa bị xóa **không còn xuất hiện** trong danh sách kết quả trả về.
- **Bước 5**: Kiểm tra trực tiếp dưới Database:
  ```sql
  SELECT Id, Title, IsDeleted FROM Events WHERE Id = 'EVENT_ID_001'
  ```
  Xác nhận bản ghi vẫn tồn tại dưới DB nhưng cột `IsDeleted` đã được cập nhật thành `1`.

### 2. Test Ràng buộc khi Cập nhật (Update Integrity)
- **Kịch bản thành công**: Thực hiện `PUT /api/events/{EVENT_ID}` cập nhật tiêu đề sự kiện chưa diễn ra. Nhận kết quả cập nhật thành công.
- **Kịch bản thất bại 1 (Sai ID)**: Gọi `PUT /api/events/{ID_KHONG_TON_TAI}`. Hệ thống phải trả về `404 Not Found` từ Global Exception Middleware.
- **Kịch bản thất bại 2 (Đã bán vé)**: Giả lập giảm `AvailableQuantity` của vé thuộc sự kiện xuống thấp hơn `TotalQuantity` dưới DB. Gọi `PUT` cập nhật thay đổi `StartTime`. Hệ thống phải chặn lại và trả về `400 Bad Request` với message: *"Không thể thay đổi thời gian diễn ra của sự kiện khi đã có vé được bán ra."*

### 3. Test Lọc và Tìm kiếm nâng cao
- Thực hiện gọi `GET /api/events` với các Query Parameter sau:
  - `?searchTerm=Hà Nội`: Lọc ra các sự kiện diễn ra ở Hà Nội hoặc tiêu đề chứa chữ Hà Nội.
  - `?minPrice=200000&maxPrice=500000`: Chỉ trả về các sự kiện có loại vé nằm trong khoảng giá 200k - 500k.
  - `?sortBy=price_asc`: Xác nhận danh sách sự kiện được sắp xếp tăng dần theo mức giá vé rẻ nhất của sự kiện đó.

---

## ✅ Kết quả cần đạt sau buổi học

Sau khi kết thúc buổi 8, bạn phải đạt được các yêu cầu sau:
1. **Hoàn thiện 100% CRUD**: Tạo mới, xem chi tiết, danh sách, cập nhật, xóa sự kiện.
2. **Không mất mát dữ liệu**: Cơ chế Soft Delete hoạt động hoàn hảo, thực tế không dùng câu lệnh DELETE vật lý đối với Event.
3. **Bảo vệ nghiệp vụ**: Không có lỗi logic xảy ra khi admin cố tình sửa đổi ngày giờ sự kiện đã có khách đặt hàng.
4. **Bộ lọc cực mạnh**: API Get Events hỗ trợ tối ưu các bộ lọc nâng cao phục vụ cho giao diện tìm kiếm Frontend.

---

## 🎯 Checklist hoàn thành

- [ ] Thêm thuộc tính `IsDeleted` vào thực thể `Event`
- [ ] Tạo Migration `AddSoftDeleteToEvent` và chạy lệnh Update Database
- [ ] Cấu hình Global Query Filter `HasQueryFilter(e => !e.IsDeleted)` trong `FlashTicketDbContext`
- [ ] Cập nhật DTO `EventQueryParameters` với các thuộc tính lọc nâng cao mới
- [ ] Viết Extension Method `BuildEventFilterQuery` xử lý biểu thức WHERE động
- [ ] Áp dụng `BuildEventFilterQuery` vào repository `GetEventsPagedAsync`
- [ ] Tạo DTO `UpdateEventRequest` và cấu hình bộ xác thực đầu vào `UpdateEventRequestValidator`
- [ ] Đăng ký Validator mới vào DI container trong file cấu hình
- [ ] Hiện thực hóa logic nghiệp vụ `UpdateEventAsync` trong `EventService` với các check integrity
- [ ] Hiện thực hóa logic nghiệp vụ `DeleteEventAsync` (Soft delete) trong `EventService`
- [ ] Hoàn thiện 2 Action endpoint PUT và DELETE được bảo vệ bằng quyền Admin trong `EventController`
- [ ] Build thành công dự án (`dotnet build`) và dùng Postman test qua toàn bộ kịch bản nghiệp vụ

---

**Kết thúc Buổi 8 – Complete Events Management (Full CRUD Events) & Advanced Dynamic Search/Filtering**
