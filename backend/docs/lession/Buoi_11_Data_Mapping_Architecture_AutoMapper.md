# Buổi 11: Áp dụng Kiến trúc Ánh xạ Dữ liệu (AutoMapper / Mapster) & Tách biệt Toàn diện Entity - DTO

## Chủ đề: Chuẩn hóa Mapping Profile, Tối ưu Truy vấn EF Core bằng Projection (.ProjectTo) và Tuyệt đối Cô lập Domain Model với Tầng API

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn bước vào **Buổi 11**! Trải qua 10 buổi vừa rồi, hệ thống **FlashTicket** đã có đầy đủ từ kiến trúc phân lớp Clean Architecture, bảo mật JWT, CRUD Sự kiện, cho đến kỹ thuật xử lý Race Condition & Concurrency Control tiên tiến để chống quá tải khi bán vé.

Hôm nay chúng ta sẽ chuẩn hóa một trong những nguyên tắc cốt lõi của Clean Architecture: **Data Mapping Architecture (Kiến trúc ánh xạ dữ liệu)**.

Sau 3 tiếng học tập và thực hành tối nay, bạn sẽ:
1. **Thấu hiểu tư duy kiến trúc cô lập Domain Model**: Giải thích lý do tuyệt đối không rò rỉ thực thể cơ sở dữ liệu (`User`, `Event`, `Ticket`, `Order`) ra bên ngoài API client.
2. **Loại bỏ Boilerplate Code**: Loại bỏ hàng chục đoạn mã ánh xạ thủ công (`new OrderResponse { Id = order.Id, ... }`) làm bẩn các câu lệnh xử lý nghiệp vụ ở tầng Application.
3. **Tối ưu hiệu năng truy vấn với EF Core Projection**: Sử dụng `.ProjectTo<TDto>()` trực tiếp trên `IQueryable` để EF Core sinh câu lệnh SQL `SELECT` thông minh, chỉ lấy đúng các cột DTO cần thiết, giúp tiết kiệm bộ nhớ RAM và băng thông kết nối Database.
4. **Chuẩn hóa cấu trúc Mapping Profiles**: Tổ chức thư mục `Common/Mappings/` chuyên nghiệp, phân tách Profile theo từng Module nghiệp vụ rõ ràng.
5. **Làm chủ các tình huống nâng cao**: Cấu hình Custom Mapping, Flattening, xử lý bẫy vòng lặp vô tận (Circular Reference Trap) trong các mối quan hệ hai chiều.

---

## 🔑 Tư duy kiến trúc (Mental Model): Vì sao Mapping Profile lại quan trọng?

### 1. Cô lập Domain Model (Domain Model Isolation)

Thực thể Domain đại diện cho cấu trúc lưu trữ và các quy tắc nghiệp vụ nội bộ của hệ thống. Trong khi đó, DTO (Data Transfer Object) đại diện cho giao thức trao đổi dữ liệu (Contract) với thế giới bên ngoài.

```text
┌────────────────────────────────┐                 ┌────────────────────────────────┐
│         DOMAIN ENTITY          │                 │          RESPONSE DTO          │
│       (FlashTicket.Domain)     │                 │     (FlashTicket.Application)  │
├────────────────────────────────┤                 ├────────────────────────────────┤
│ - Id (Guid)                    │                 │ - Id (Guid)                    │
│ - Email (string)               │   AutoMapper    │ - Email (string)               │
│ - PasswordHash (string) ❌    ├────────────────►│ - FullName (string)            │
│ - SecurityStamp (string) ❌   │   (Projection)  │ - Role (string)                │
│ - RowVersion (byte[]) ❌       │                 │                                │
│ - IsDeleted (bool) ❌          │                 │ 💡 An toàn, gọn nhẹ,           │
│ - Internal Notes ❌            │                 │    không rò rỉ dữ liệu nhạy cảm│
└────────────────────────────────┘                 └────────────────────────────────┘
```

> [!WARNING]
> **Rủi ro khi rò rỉ Entity ra bên ngoài API**:
> - **Bảo mật**: Vô tình tiết lộ `PasswordHash`, `RefreshToken`, `RowVersion` hoặc các thông tin quản trị hệ thống.
> - **Ràng buộc chặt chẽ (Tight Coupling)**: Khi bạn thay đổi cấu trúc bảng Database (ví dụ đổi tên cột `FullName` thành `FirstName` + `LastName`), các ứng dụng Frontend/Mobile tiêu thụ API sẽ lập tức bị lỗi nếu không có lớp DTO trung gian.
> - **Lỗi Serialization**: Các Navigation Property có quan hệ hai chiều (ví dụ `Event.Tickets` và `Ticket.Event`) sẽ gây ra lỗi `JsonException: A circular reference was detected` làm nổ API.

---

### 2. Tối ưu hiệu năng bằng Database Projection (`.ProjectTo`)

Khi truy vấn danh sách dữ liệu để trả về cho Client, các lập trình viên chưa kinh nghiệm thường mắc phải sai lầm: **Tải toàn bộ Entity từ Database vào bộ nhớ RAM rồi mới Map sang DTO**.

#### ❌ Cách làm sai (Memory Mapping):
```csharp
// EF Core sinh SQL: SELECT * FROM Events (Tải tất cả 30+ cột, bao gồm cả Description dài nghìn từ)
var events = await _context.Events.ToListAsync(); 

// AutoMapper chạy trên RAM của Web Server
var dtos = _mapper.Map<List<EventSummaryResponse>>(events); 
```

#### ✅ Cách làm chuẩn (Database Projection):
```csharp
// AutoMapper phân tích DTO và can thiệp trực tiếp vào IQueryable.
// EF Core sinh SQL: SELECT Id, Title, Location, StartTime FROM Events
var dtos = await _context.Events
    .ProjectTo<EventSummaryResponse>(_mapper.ConfigurationProvider)
    .ToListAsync();
```

```text
                                SO SÁNH TRUY VẤN
                                
  Memory Mapping:
  [SQL Server] ──(SELECT * - 100KB/row)──► [RAM Server] ──(Map)──► [DTO 2KB/row]
  
  EF Core Projection (.ProjectTo):
  [SQL Server] ──(SELECT 5 columns - 2KB/row)─────────► [RAM Server / DTO]
```

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ tái cấu trúc toàn bộ lớp ánh xạ dữ liệu trên tầng `FlashTicket.Application` và refactor lại các Services/Controllers ở tầng `FlashTicket.API`.

---

## ⏱️ Chặng 1: Chuẩn hóa Thư mục & Mapping Profiles (60 phút)

### Bước 1: Tổ chức lại cấu trúc thư mục

Tạo hoặc chuẩn hóa thư mục `Common/Mappings/` trong dự án [FlashTicket.Application](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application):

```text
FlashTicket.Application
└── Common
    └── Mappings
        ├── AuthMappingProfile.cs
        ├── EventMappingProfile.cs
        ├── TicketMappingProfile.cs
        └── OrderMappingProfile.cs
```

---

### Bước 2: Viết AuthMappingProfile

Tạo file [AuthMappingProfile.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Mappings/AuthMappingProfile.cs):

```csharp
using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class AuthMappingProfile : Profile
{
    public AuthMappingProfile()
    {
        // Ánh xạ từ User Entity sang UserDto / AuthResponse
        CreateMap<User, UserDto>();
        
        CreateMap<User, AuthResponse>()
            .ForMember(dest => dest.User, opt => opt.MapFrom(src => src));
    }
}
```

---

### Bước 3: Viết EventMappingProfile (Bao gồm Custom Mapping & Nested Collections)

Tạo file [EventMappingProfile.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Mappings/EventMappingProfile.cs):

```csharp
using AutoMapper;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class EventMappingProfile : Profile
{
    public EventMappingProfile()
    {
        // 1. Ánh xạ từ Create/Update Request DTO sang Event Entity
        CreateMap<CreateEventRequest, Event>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.Tickets, opt => opt.Ignore());

        CreateMap<UpdateEventRequest, Event>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.CreatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.Tickets, opt => opt.Ignore());

        // 2. Ánh xạ từ Event Entity sang Response DTO chi tiết (Bao gồm danh sách Ticket con)
        CreateMap<Event, EventResponse>()
            .ForMember(dest => dest.Tickets, opt => opt.MapFrom(src => src.Tickets));

        // 3. Ánh xạ từ Event Entity sang Response DTO dạng danh sách thu gọn (Projection)
        CreateMap<Event, EventSummaryResponse>()
            .ForMember(dest => dest.TotalTicketTypes, opt => opt.MapFrom(src => src.Tickets.Count))
            .ForMember(dest => dest.IsSoldOut, opt => opt.MapFrom(src => 
                src.Tickets.Any() && src.Tickets.All(t => t.AvailableQuantity == 0)));
    }
}
```

---

### Bước 4: Viết TicketMappingProfile

Tạo file [TicketMappingProfile.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Mappings/TicketMappingProfile.cs):

```csharp
using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class TicketMappingProfile : Profile
{
    public TicketMappingProfile()
    {
        // Ánh xạ giữa Ticket Entity và DTO
        CreateMap<Ticket, TicketTypeResponse>();

        CreateMap<CreateTicketRequest, Ticket>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.AvailableQuantity, opt => opt.MapFrom(src => src.TotalQuantity))
            .ForMember(dest => dest.RowVersion, opt => opt.Ignore())
            .ForMember(dest => dest.Event, opt => opt.Ignore())
            .ForMember(dest => dest.OrderDetails, opt => opt.Ignore());
    }
}
```

---

### Bước 5: Viết OrderMappingProfile (Cấu hình Flattening & Map Navigation Property)

Tạo file [OrderMappingProfile.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Mappings/OrderMappingProfile.cs):

```csharp
using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class OrderMappingProfile : Profile
{
    public OrderMappingProfile()
    {
        // 1. Ánh xạ từ OrderDetail sang OrderItemResponse
        // Custom Mapping: Lấy tên loại vé (TicketType) từ Navigation Property Ticket.TicketType
        CreateMap<OrderDetail, OrderItemResponse>()
            .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.Ticket.TicketType))
            .ForMember(dest => dest.UnitPrice, opt => opt.MapFrom(src => src.UnitPrice));

        // 2. Ánh xạ từ Order Entity sang OrderResponse
        CreateMap<Order, OrderResponse>()
            .ForMember(dest => dest.CustomerName, opt => opt.MapFrom(src => src.User.Name))
            .ForMember(dest => dest.CustomerEmail, opt => opt.MapFrom(src => src.User.Email))
            .ForMember(dest => dest.Items, opt => opt.MapFrom(src => src.OrderDetails));
    }
}
```

---

## ⏱️ Chặng 2: Nâng cấp AutoMapper Registration & Projection (60 phút)

### Bước 1: Đăng ký AutoMapper tự động quét Profiles từ Assembly

Mở file [Program.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Program.cs) ở tầng API và bổ sung cấu hình DI:

```csharp
using FlashTicket.Application.Common.Mappings;

var builder = WebApplication.CreateBuilder(args);

// ... Các service khác ...

// Đăng ký tự động quét toàn bộ Profile từ Assembly của tầng Application
builder.Services.AddAutoMapper(typeof(EventMappingProfile).Assembly);

var app = builder.Build();
```

---

### Bước 2: Nâng cấp hàm Extension Projection hỗ trợ Phân trang (`ToPagedListAsync`)

Tạo hoặc cập nhật file [IQueryableExtensions.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Extensions/IQueryableExtensions.cs):

```csharp
using AutoMapper;
using AutoMapper.QueryableExtensions;
using FlashTicket.Application.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Application.Common.Extensions;

public static class IQueryableExtensions
{
    /// <summary>
    /// Thực hiện SQL Projection (.ProjectTo) trực tiếp trên IQueryable và trả về PagedResult
    /// </summary>
    public static async Task<PagedResult<TDestination>> ToPagedListProjectedAsync<TSource, TDestination>(
        this IQueryable<TSource> query,
        IConfigurationProvider configuration,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var count = await query.CountAsync(cancellationToken);
        
        var items = await query
            .ProjectTo<TDestination>(configuration)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<TDestination>(items, count, pageNumber, pageSize);
    }
}
```

---

### Bước 3: Refactor các Read Queries trong `EventService`

Mở file [EventService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/EventService.cs) và áp dụng `.ProjectTo`:

```csharp
public class EventService : IEventService
{
    private readonly IFlashTicketDbContext _context;
    private readonly IMapper _mapper;

    public EventService(IFlashTicketDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<PagedResult<EventSummaryResponse>> GetEventsAsync(int pageNumber, int pageSize)
    {
        // TRƯỚC KHI REFACTOR (Cách cũ - Load toàn bộ Entity rồi Map trên RAM):
        // var events = await _context.Events.Include(e => e.Tickets).ToListAsync();
        // var dtos = _mapper.Map<List<EventSummaryResponse>>(events);

        // SAU KHI REFACTOR (Chuẩn Clean Architecture & EF Core Projection):
        return await _context.Events
            .AsNoTracking()
            .OrderByDescending(e => e.CreatedAt)
            .ToPagedListProjectedAsync<Event, EventSummaryResponse>(
                _mapper.ConfigurationProvider, 
                pageNumber, 
                pageSize);
    }

    public async Task<EventResponse?> GetEventByIdAsync(Guid id)
    {
        return await _context.Events
            .AsNoTracking()
            .Where(e => e.Id == id)
            .ProjectTo<EventResponse>(_mapper.ConfigurationProvider)
            .FirstOrDefaultAsync();
    }
}
```

---

## ⏱️ Chặng 3: Rà soát & Refactor Code Smells (60 phút)

### Bước 1: Rà soát và loại bỏ 100% Code khởi tạo Response thủ công

Tiến hành quét toàn bộ codebase tầng `FlashTicket.Application` và `FlashTicket.API`. 

#### ❌ Mẫu code lỗi (Code Smell):
```csharp
// Khởi tạo object DTO thủ công ở Service
var response = new OrderResponse 
{
    Id = order.Id,
    OrderCode = order.OrderCode,
    TotalAmount = order.TotalAmount,
    CustomerName = user.Name
};
```

#### ✅ Mẫu code chuẩn sau Refactor:
```csharp
// Sử dụng IMapper ngắn gọn và đồng nhất
var response = _mapper.Map<OrderResponse>(order);
```

---

### Bước 2: Bảng kiểm tra toàn vẹn API Endpoint (Zero Domain Entity Leakage)

Rà soát tất cả các Controller endpoints ở tầng `FlashTicket.API` để đảm bảo kiểu trả về kiểu `ActionResult<T>` luôn chứa DTO:

| Controller | Method / Endpoint | Kiểu dữ liệu trả về | Kiểm tra Entity Leakage |
| :--- | :--- | :--- | :--- |
| `AuthController` | `POST /api/auth/login` | `ActionResult<AuthResponse>` | ✅ Pass (Không chứa PasswordHash) |
| `AuthController` | `GET /api/auth/me` | `ActionResult<UserDto>` | ✅ Pass (Đã lược bỏ SecurityStamp) |
| `EventsController` | `GET /api/events` | `ActionResult<PagedResult<EventSummaryResponse>>` | ✅ Pass (Chỉ lấy cột cần thiết) |
| `EventsController` | `GET /api/events/{id}` | `ActionResult<EventResponse>` | ✅ Pass (Tách biệt hoàn toàn) |
| `OrdersController` | `POST /api/orders/checkout` | `ActionResult<OrderResponse>` | ✅ Pass (Map OrderDetail -> OrderItemResponse) |

---

### Bước 3: Chạy lại kịch bản kiểm thử Postman nghiệm thu

Mở **Postman** và chạy lại bộ test suite tự động cho toàn bộ hệ thống FlashTicket:

1. **Auth API Suite**:
   - `POST /api/auth/register` $\rightarrow$ Trả về `UserDto` không có `PasswordHash`.
   - `POST /api/auth/login` $\rightarrow$ Trả về `AuthResponse` chứa Token và `UserDto`.
2. **Events API Suite**:
   - `GET /api/events` $\rightarrow$ Kiểm tra JSON trả về chỉ gồm các trường của `EventSummaryResponse`.
   - `POST /api/events` $\rightarrow$ Tạo sự kiện mới và kiểm tra response map từ Entity sang `EventResponse`.
3. **Orders API Suite**:
   - `POST /api/orders/checkout` $\rightarrow$ Đặt vé thành công, JSON chứa `OrderResponse` kèm mảng `Items` đã map tên `TicketTypeName`.

```json
// Ví dụ JSON Response chuẩn từ /api/orders/checkout
{
  "id": "e7b8c9d0-1234-4567-89ab-cdef01234567",
  "orderCode": "ORD-20260820-99",
  "customerName": "Nguyen Van A",
  "customerEmail": "nguyenvana@gmail.com",
  "totalAmount": 1500000.0,
  "status": "Paid",
  "createdAt": "2026-08-20T13:30:00Z",
  "items": [
    {
      "ticketId": "a1b2c3d4-0000-1111-2222-333344445555",
      "ticketTypeName": "Vé VIP Zone A",
      "quantity": 2,
      "unitPrice": 750000.0,
      "subTotal": 1500000.0
    }
  ]
}
```

---

## 💡 Lời khuyên của Mentor

### 1. Cảnh báo Bẫy Circular Reference (Lỗi vòng lặp vô tận)

> [!CAUTION]
> **Hiện tượng**: Khi Entity `Event` chứa danh sách `Tickets`, và Entity `Ticket` chứa đối tượng tham chiếu ngược lại `Event`. Nếu bạn cấu hình AutoMapper mà không tách biệt DTO con (`TicketTypeResponse` không chứa property `EventResponse`), AutoMapper hoặc System.Text.Json sẽ bị nổ bộ nhớ do vòng lặp vô tận `Event -> Ticket -> Event -> Ticket...`.
> 
> **Cách khắc phục chuẩn kiến trúc**:
> 1. Thiết kế DTO phẳng và ngắn gọn: `TicketTypeResponse` tuyệt đối không chứa thuộc tính `EventResponse Event`.
> 2. Sử dụng cấu hình `MaxDepth(1)` hoặc chỉ map các trường cụ thể khi cần thiết.

### 2. Prompt tham khảo cho Cursor AI / Copilot

Khi bạn cần hỗ trợ sinh mã Mapping Profile cho các Entity phức tạp, hãy sử dụng prompt chuẩn sau:

> *"Hãy viết cho tôi EventMappingProfile và OrderMappingProfile bằng AutoMapper trong .NET 8, cấu hình rõ ràng việc map từ Entity sang Response DTO bao gồm cả danh sách con (Nested Collections). Lưu ý: Dùng .ForMember() để map các thuộc tínhNavigation Property như Ticket.TicketType sang TicketTypeName trong DTO và đảm bảo không bị lỗi vòng lặp Circular Reference."*

---

## 🎯 Checklist hoàn thành Buổi 11

- [ ] Tạo thư mục `Common/Mappings/` trong tầng `FlashTicket.Application`
- [ ] Tạo `AuthMappingProfile.cs` (Map `User` $\rightarrow$ `UserDto`, `AuthResponse`)
- [ ] Tạo `EventMappingProfile.cs` (Map `Event` $\leftrightarrow$ `EventResponse`, `EventSummaryResponse`, `CreateEventRequest`)
- [ ] Tạo `TicketMappingProfile.cs` (Map `Ticket` $\leftrightarrow$ `TicketTypeResponse`, `CreateTicketRequest`)
- [ ] Tạo `OrderMappingProfile.cs` (Map `Order` $\rightarrow$ `OrderResponse`, `OrderDetail` $\rightarrow$ `OrderItemResponse`)
- [ ] Đăng ký `AddAutoMapper` quét Assembly trong `Program.cs`
- [ ] Refactor `IQueryableExtensions.cs` bổ sung `ToPagedListProjectedAsync` sử dụng `.ProjectTo`
- [ ] Refactor `EventService.cs` và `OrderService.cs` chuyển các Read Queries sang `.ProjectTo`
- [ ] Rà soát 100% Services/Controllers, loại bỏ hoàn toàn các đoạn code khởi tạo `new ...Response` thủ công
- [ ] Kiểm tra tính toàn vẹn: Đảm bảo 0% Entity rò rỉ trực tiếp ra các API Response
- [ ] Chạy thành công bộ kịch bản kiểm thử Postman nghiệm thu cho toàn bộ các API (Auth, Events, Tickets, Orders)

---

**Kết thúc Buổi 11 – Áp dụng Kiến trúc Ánh xạ Dữ liệu & Tách biệt Toàn diện Entity - DTO**
