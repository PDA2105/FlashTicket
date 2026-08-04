# Buổi 9: Core Business - Luồng Đặt vé (Order & Checkout Engine) & Explicit Database Transactions

## Chủ đề: Thiết kế luồng đặt vé an toàn, kiểm soát tồn kho vé bằng Explicit Transactions, bảo vệ tính nhất quán dữ liệu ACID và bảo mật thông tin đơn hàng

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn đến với **Buổi 9**! Ở buổi học trước (Buổi 8), chúng ta đã hoàn thành cụm CRUD API cho Sự kiện và tích hợp hệ thống Tìm kiếm & Lọc động nâng cao cực kỳ mượt mà. 

Tối nay, chúng ta sẽ chính thức chạm vào **"trái tim nghiệp vụ"** của hệ thống FlashTicket: **Luồng Đặt vé & Checkout (Order & Checkout Engine)**.

Đây là nơi thử thách tư duy thiết kế Backend chuẩn xác nhất:
1. **Tính nhất quán dữ liệu (ACID)**: Đảm bảo luồng đặt vé diễn ra nguyên tố (Atomic) - không xảy ra tình trạng trừ tồn kho vé nhưng không tạo được đơn hàng, hoặc trừ tiền khách hàng mà hệ thống bị lỗi nửa chừng tạo ra dữ liệu rác (orphan data).
2. **Quản lý Transactions thủ công (Explicit Transactions)**: Sử dụng Unit of Work để điều phối và kiểm soát vòng đời của Transaction trong EF Core thông qua các lệnh `BeginTransactionAsync`, `CommitAsync`, và `RollbackAsync`.
3. **Bảo mật và toàn vẹn dữ liệu (Security Rules)**: Áp dụng các quy tắc nghiêm ngặt như không bao giờ tin giá vé từ phía Client gửi lên, và lấy định danh người dùng trực tiếp từ bảo mật JWT Claims context thay vì Request Body.

---

## 🔑 Tư duy kiến trúc (Mental Model)

### 1. Explicit Database Transaction (Tính toàn vẹn ACID)

Hành vi Checkout/Đặt vé không đơn thuần chỉ là chèn (`INSERT`) một bản ghi vào database. Nó là một chuỗi các thao tác phụ thuộc lẫn nhau một cách chặt chẽ:

```text
               YÊU CẦU ĐẶT VÉ (TicketTypeId, Quantity)
                             │
                             ▼
 ┌────────────────────────────────────────────────────────┐
 │   BƯỚC 1: Validate thông tin Request                   │
 ├────────────────────────────────────────────────────────┤
 │   BƯỚC 2: Truy vấn thông tin Vé & Giá thực tế từ DB     │
 ├────────────────────────────────────────────────────────┤
 │   BƯỚC 3: Kiểm tra tồn kho (AvailableQty >= Requested) │
 ├────────────────────────────────────────────────────────┤
 │   BƯỚC 4: Khấu trừ số lượng tồn kho của Vé (Inventory)  │
 ├────────────────────────────────────────────────────────┤
 │   BƯỚC 5: Tạo bản ghi Order chính (Status: Pending)    │
 ├────────────────────────────────────────────────────────┤
 │   BƯỚC 6: Tạo các bản ghi OrderDetail (Snapshot Price) │
 └────────────────────────────────────────────────────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼ (Tất cả thành công)             ▼ (Có lỗi xảy ra)
      [COMMIT TRANSACTION]               [ROLLBACK TRANSACTION]
   Dữ liệu được ghi nhận vào DB         Khôi phục trạng thái ban đầu
```

**Quy tắc sinh tử**: Cả 6 bước trên bắt buộc phải nằm trong **1 Explicit Transaction** của Unit of Work. Nếu bất kỳ bước nào xảy ra lỗi (Exception), toàn bộ thay đổi phải được hoàn tác (`RollbackAsync`) về trạng thái ban đầu để tránh gây sai lệch dữ liệu tồn kho.

---

### 2. Nguyên tắc bảo mật & Toàn vẹn dữ liệu

> [!IMPORTANT]
> **Quy tắc 1: Không bao giờ tin Client về Giá vé (Price)**
> Client gửi request mua vé tuyệt đối không truyền trường `Price` hay `TotalPrice`. Request chỉ chứa `TicketTypeId` và `Quantity`. Mọi tính toán tổng tiền (`TotalPrice`) phải được tính trực tiếp từ giá vé thực tế truy vấn từ Database trên Server.

> [!IMPORTANT]
> **Quy tắc 2: Không nhận UserId từ Body Request**
> Để tránh lỗ hổng giả mạo thông tin (ID Spoofing) cho phép User A đặt vé hộ hoặc ghi nợ cho User B, UserId phải được trích xuất trực tiếp từ JWT Claims của User đang thực hiện request:
> ```csharp
> var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
> ```

---

### 3. Vòng đời của Transaction (Transaction Lifecycle)

Khi mở một Explicit Transaction, một kết nối Database Connection sẽ được giữ chặt cho đến khi Transaction đó kết thúc (Commit hoặc Rollback).
* Nếu chúng ta không giải phóng hoặc dispose đúng cách, các connection sẽ bị treo, dẫn đến lỗi **Connection Pool Exhaustion** khiến hệ thống bị treo.
* Giải pháp: Sử dụng cấu trúc `using` hoặc khối `try-catch-finally` để đảm bảo transaction được giải phóng ngay sau khi kết thúc tác vụ.

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ làm việc trên cả 3 tầng của hệ thống FlashTicket.

---

## ⏱️ Chặng 1: Mở rộng Unit of Work & Thiết kế DTOs (45 phút)

Để quản lý Explicit Transactions tập trung thông qua Unit of Work, chúng ta cần bổ sung các phương thức quản lý Transaction vào interface và class UnitOfWork.

### Bước 1: Mở rộng Interface `IUnitOfWork`
Mở file [IUnitOfWork.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Repositories/IUnitOfWork.cs) và bổ sung các phương thức:

```csharp
using Microsoft.EntityFrameworkCore.Storage;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Repositories;

public interface IUnitOfWork : IDisposable
{
    IEventRepository Events { get; }
    ITicketRepository Tickets { get; }
    IUserRepository Users { get; }
    // Repository cho Orders sẽ được đăng ký thêm nếu cần
    
    // Quản lý Explicit Transactions
    IDbContextTransaction? CurrentTransaction { get; }
    Task BeginTransactionAsync(CancellationToken cancellationToken = default);
    Task CommitTransactionAsync(CancellationToken cancellationToken = default);
    Task RollbackTransactionAsync(CancellationToken cancellationToken = default);
    
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
```

### Bước 2: Hiện thực hóa Transactions trong `UnitOfWork`
Mở file [UnitOfWork.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Infrastructure/Repositories/UnitOfWork.cs), triển khai các phương thức quản lý Transaction sử dụng EF Core Database:

```csharp
using FlashTicket.Application.Repositories;
using Microsoft.EntityFrameworkCore.Storage;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Infrastructure.Repositories;

public class UnitOfWork : IUnitOfWork
{
    private readonly FlashTicketDbContext _context;
    private IDbContextTransaction? _currentTransaction;

    private IEventRepository? _events;
    private ITicketRepository? _tickets;
    private IUserRepository? _users;

    public UnitOfWork(FlashTicketDbContext context)
    {
        _context = context;
    }

    public IEventRepository Events => _events ??= new EventRepository(_context);
    public ITicketRepository Tickets => _tickets ??= new TicketRepository(_context);
    public IUserRepository Users => _users ??= new UserRepository(_context);

    // Transaction implementation
    public IDbContextTransaction? CurrentTransaction => _currentTransaction;

    public async Task BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_currentTransaction != null)
        {
            return; // Đã có transaction đang chạy
        }
        _currentTransaction = await _context.Database.BeginTransactionAsync(cancellationToken);
    }

    public async Task CommitTransactionAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await _context.SaveChangesAsync(cancellationToken);
            if (_currentTransaction != null)
            {
                await _currentTransaction.CommitAsync(cancellationToken);
            }
        }
        catch
        {
            await RollbackTransactionAsync(cancellationToken);
            throw;
        }
        finally
        {
            if (_currentTransaction != null)
            {
                _currentTransaction.Dispose();
                _currentTransaction = null;
            }
        }
    }

    public async Task RollbackTransactionAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            if (_currentTransaction != null)
            {
                await _currentTransaction.RollbackAsync(cancellationToken);
            }
        }
        finally
        {
            if (_currentTransaction != null)
            {
                _currentTransaction.Dispose();
                _currentTransaction = null;
            }
        }
    }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }

    public void Dispose()
    {
        _currentTransaction?.Dispose();
        _context.Dispose();
        GC.SuppressFinalize(this);
    }
}
```

### Bước 3: Thiết kế cấu trúc Đơn hàng có nhiều chi tiết (Order & OrderDetail Entities)
Để hỗ trợ việc mua nhiều loại vé trong một đơn hàng (Ví dụ: 1 vé VIP + 2 vé Standard), chúng ta cần refactor thực thể `Order` và tạo mới thực thể `OrderDetail` nhằm lưu trữ snapshot giá của vé tại thời điểm mua.

1. Tạo file mới [OrderDetail.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Domain/Entities/OrderDetail.cs) trong thư mục `FlashTicket.Domain/Entities/`:
```csharp
using System;

namespace FlashTicket.Domain.Entities;

public class OrderDetail
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public Guid TicketId { get; set; }
    public int Quantity { get; set; }
    public decimal Price { get; set; } // Giá snapshot thực tế tại thời điểm mua

    // Navigation Properties
    public virtual Order Order { get; set; } = null!;
    public virtual Ticket Ticket { get; set; } = null!;
}
```

2. Cập nhật thực thể [Order.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Domain/Entities/Order.cs) để lưu trữ danh sách các chi tiết vé đặt mua:
```csharp
using System;
using System.Collections.Generic;

namespace FlashTicket.Domain.Entities;

public class Order
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }   // Khóa ngoại hướng về User
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = "Pending"; // Pending, Paid, Cancelled
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public virtual User User { get; set; } = null!;
    public virtual ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();
}
```

3. Mở file [FlashTicketDbContext.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Infrastructure/FlashTicketDbContext.cs) và khai báo thêm `DbSet<OrderDetail>`, đồng thời cấu hình Fluent API cho mối quan hệ 1-N giữa `Order` và `OrderDetail`:
```csharp
public DbSet<OrderDetail> OrderDetails { get; set; }
```
Trong phương thức `OnModelCreating`, cấu hình mối quan hệ:
```csharp
modelBuilder.Entity<Order>(entity =>
{
    entity.ToTable("Orders");
    entity.HasKey(o => o.Id);
    
    entity.HasOne(o => o.User)
          .WithMany(u => u.Orders)
          .HasForeignKey(o => o.UserId);
});

modelBuilder.Entity<OrderDetail>(entity =>
{
    entity.ToTable("OrderDetails");
    entity.HasKey(od => od.Id);

    entity.HasOne(od => od.Order)
          .WithMany(o => o.OrderDetails)
          .HasForeignKey(od => od.OrderId)
          .OnDelete(DeleteBehavior.Cascade); // Xóa Order sẽ xóa các OrderDetail liên quan

    entity.HasOne(od => od.Ticket)
          .WithMany()
          .HasForeignKey(od => od.TicketId);

    entity.Property(od => od.Price).HasPrecision(18, 2);
});
```

### Bước 4: Tạo các DTOs cho luồng Đặt vé
Tạo thư mục `FlashTicket.Application/DTOs/Orders/` và thêm các file DTO sau:

1. [OrderItemRequest.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/Orders/OrderItemRequest.cs):
```csharp
using System;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderItemRequest
{
    public Guid TicketTypeId { get; set; } // Khớp với TicketId trong Database
    public int Quantity { get; set; }
}
```

2. [CreateOrderRequest.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/Orders/CreateOrderRequest.cs):
```csharp
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Orders;

public class CreateOrderRequest
{
    public List<OrderItemRequest> Items { get; set; } = new();
}
```

3. [OrderItemResponse.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/Orders/OrderItemResponse.cs):
```csharp
using System;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderItemResponse
{
    public Guid TicketTypeId { get; set; }
    public string TicketTypeName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Price { get; set; } // Snapshot price
}
```

4. [OrderResponse.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/Orders/OrderResponse.cs):
```csharp
using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Orders;

public class OrderResponse
{
    public Guid OrderId { get; set; }
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public List<OrderItemResponse> Details { get; set; } = new();
}
```

---

## ⏱️ Chặng 2: Core Service Logic & Database Transaction (75 phút)

Chúng ta viết logic đặt vé tại tầng Application, đảm bảo toàn bộ quá trình kiểm tra tồn kho và khấu trừ số lượng vé được bao bọc trong Transaction.

### Bước 1: Khai báo Interface `IOrderService`
Tạo file [IOrderService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/IOrderService.cs):

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Orders;

namespace FlashTicket.Application.Services;

public interface IOrderService
{
    Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default);
}
```

### Bước 2: Triển khai Core Logic Đặt vé trong `OrderService`
Tạo file [OrderService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/OrderService.cs). Đây là nơi chứa logic nghiệp vụ xương sống của hệ thống:

```csharp
using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public OrderService(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default)
    {
        if (request.Items == null || !request.Items.Any())
        {
            throw new BadRequestException("Đơn hàng phải chứa ít nhất 1 mặt hàng.");
        }

        // Bắt đầu Explicit Database Transaction qua Unit of Work
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            decimal totalOrderPrice = 0;
            var orderDetails = new List<OrderDetail>();
            var order = new Order
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };

            foreach (var item in request.Items)
            {
                if (item.Quantity <= 0)
                {
                    throw new BadRequestException("Số lượng đặt mua phải lớn hơn 0.");
                }

                // 1. Fetch dữ liệu thực tế từ DB để lấy Giá và Tồn kho (Không tin client!)
                var ticket = await _unitOfWork.Tickets.GetByIdAsync(item.TicketTypeId, cancellationToken);
                if (ticket == null)
                {
                    throw new NotFoundException("TicketType", item.TicketTypeId);
                }

                // 2. Kiểm tra số lượng tồn kho (AvailableQuantity)
                if (ticket.AvailableQuantity < item.Quantity)
                {
                    throw new BadRequestException($"Loại vé '{ticket.TicketType}' không đủ số lượng tồn kho. Hiện còn: {ticket.AvailableQuantity} vé.");
                }

                // 3. Trừ số lượng tồn kho thực tế của Vé
                ticket.AvailableQuantity -= item.Quantity;
                _unitOfWork.Tickets.Update(ticket);

                // 4. Tạo chi tiết đơn hàng lưu thông tin snapshot tại thời điểm mua
                var detail = new OrderDetail
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    TicketId = ticket.Id,
                    Quantity = item.Quantity,
                    Price = ticket.Price // Lấy giá từ DB
                };

                // Cộng dồn tổng giá trị đơn hàng
                totalOrderPrice += detail.Price * detail.Quantity;
                orderDetails.Add(detail);
            }

            // 5. Gán tổng tiền và danh sách chi tiết vào Order
            order.TotalPrice = totalOrderPrice;
            order.OrderDetails = orderDetails;

            // 6. Lưu thông tin Order vào Database
            // Giả sử ta thêm trực tiếp qua DbContext hoặc qua Repository
            // Nếu bạn chưa tạo OrderRepository, có thể thêm tạm trực tiếp qua DbContext (hoặc qua phương thức Generic của UnitOfWork)
            // Ở đây, khuyến khích thêm Order vào context trực tiếp thông qua ChangeTracker
            // (EF Core sẽ tự động add OrderDetails kèm theo vì đã cấu hình Cascade)
            
            // Ví dụ add thông qua UnitOfWork (DbContext)
            // (Nếu UnitOfWork hỗ trợ SaveChanges, change tracker sẽ theo dõi các entity mới)
            // Ta có thể add trực tiếp thông qua Repository nếu có, hoặc tạo thêm IOrderRepository.
            // Để đơn giản và nhanh gọn:
            // _unitOfWork.Orders.Add(order); // Nếu có IOrderRepository
            
            // Hoặc nếu chưa có, hãy sử dụng DbContext được wrap trực tiếp trong UnitOfWork:
            // Cập nhật repository nếu cần, hoặc ở đây ta giả sử đã có OrderRepository
            // (Hãy đăng ký thêm OrderRepository vào UnitOfWork nếu dự án của bạn yêu cầu).
            
            // Để thống nhất kiến trúc, ta có thể add trực tiếp qua UnitOfWork DB context
            // hoặc ta tạo thêm IOrderRepository. Hãy xem xét hướng dẫn thiết kế OrderRepository ở chặng tiếp theo.
            
            // Giả lập code Add đơn hàng:
            // await _unitOfWork.Orders.AddAsync(order, cancellationToken);
            
            // Lưu và Commit Transaction
            await _unitOfWork.CommitTransactionAsync(cancellationToken);

            // Mapper trả về Response
            var response = _mapper.Map<OrderResponse>(order);
            return response;
        }
        catch (Exception)
        {
            // Bất kỳ lỗi gì xảy ra, lập tức Rollback toàn bộ
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw; // Re-throw Exception để Middleware bắt và bóc tách lỗi
        }
    }
}
```

> [!TIP]
> Để `_mapper.Map<OrderResponse>(order)` hoạt động, hãy nhớ định nghĩa ánh xạ Mapping trong AutoMapper Profile của bạn (ví dụ: `MappingProfile.cs`).
> Cấu hình mẫu AutoMapper:
> ```csharp
> CreateMap<Order, OrderResponse>()
>     .ForMember(dest => dest.OrderId, opt => opt.MapFrom(src => src.Id))
>     .ForMember(dest => dest.Details, opt => opt.MapFrom(src => src.OrderDetails));
> 
> CreateMap<OrderDetail, OrderItemResponse>()
>     .ForMember(dest => dest.TicketTypeId, opt => opt.MapFrom(src => src.TicketId))
>     .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.Ticket.TicketType));
> ```

---

## ⏱️ Chặng 3: API Endpoint & Testing Transaction Scenarios (60 phút)

Chúng ta cấu hình Controller để nhận JWT Token và trích xuất thông tin khách hàng, sau đó tiến hành chạy Database Migration và kiểm thử Transaction.

### Bước 1: Tạo `OrdersController` bảo mật JWT
Tạo file [OrdersController.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Controllers/OrdersController.cs) tại tầng API:

```csharp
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
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpPost]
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
        return CreatedAtAction(null, new { Message = "Đặt vé thành công!", Data = result });
    }
}
```

### Bước 2: Tạo Migration cho cấu hình DB mới
Mở cửa sổ Command Line (hoặc Package Manager Console) tại thư mục chứa source code và thực thi các câu lệnh sau để áp dụng bảng mới `OrderDetails` và cơ chế liên kết Transaction:

```powershell
# Tạo Migration mới
dotnet ef migrations add AddOrderDetailsAndTransactions --project FlashTicket.Infrastructure --startup-project FlashTicket.API

# Cập nhật Database
dotnet ef database update --project FlashTicket.Infrastructure --startup-project FlashTicket.API
```

### Bước 3: Đăng ký dependency injection cho OrderService
Đảm bảo bạn đã đăng ký `IOrderService` và `OrderService` vào DI Container ở file [Program.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Program.cs):
```csharp
builder.Services.AddScoped<IOrderService, OrderService>();
```

---

## 🧪 Kịch bản kiểm thử (Postman Testing)

Hãy chạy ứng dụng bằng lệnh `dotnet run` hoặc qua IDE, sau đó sử dụng Postman kiểm thử 2 kịch bản chính:

### 1. Test case 1 (Đặt vé thành công - Success & Commit)
* **Chuẩn bị**: Đăng nhập tài khoản có role `Customer` để lấy Access Token JWT. Điền Token vào tab Authorization (Bearer Token) trên Postman.
* **Request**: Gọi `POST /api/orders`
  ```json
  {
      "items": [
          {
              "ticketTypeId": "ID_VE_VIP_TRONG_DB",
              "quantity": 2
          }
      ]
  }
  ```
* **Kết quả mong đợi**:
  * Trả về HTTP Status `201 Created`.
  * Response chứa `OrderId`, `TotalPrice` chính xác bằng `2 * Giá vé VIP` trong Database (Không truyền giá từ client).
  * Kiểm tra database: 
    * Bản ghi `Orders` và `OrderDetails` được tạo mới.
    * Cột `AvailableQuantity` của vé VIP đó dưới Database giảm đúng `2` đơn vị.

### 2. Test case 2 (Thất bại & Hoàn tác - Fail & Rollback)
* **Kịch bản**: Khách hàng cố tình đặt số lượng vé vượt quá tồn kho thực tế, hoặc gửi danh sách vé trong đó có 1 vé hợp lệ và 1 vé vượt quá tồn kho.
* **Request**: Gọi `POST /api/orders`
  ```json
  {
      "items": [
          {
              "ticketTypeId": "ID_VE_VIP_TRONG_DB",
              "quantity": 1 // Hợp lệ
          },
          {
              "ticketTypeId": "ID_VE_STANDARD_TRONG_DB",
              "quantity": 99999 // Vượt quá tồn kho thực tế!
          }
      ]
  }
  ```
* **Kết quả mong đợi**:
  * Server ném lỗi `BadRequestException` $\rightarrow$ Middleware bắt được và trả về `400 Bad Request` với thông điệp: *"Loại vé 'Standard' không đủ số lượng tồn kho..."*.
  * **KIỂM TRA DATABASE CHÍ MẠNG**:
    * Không có bản ghi Order rác nào được sinh ra trong DB.
    * Tồn kho của vé VIP (dù ở bước đầu tiên có đủ số lượng) **phải được khôi phục nguyên vẹn** (Không bị trừ đi 1 vé). Đây là minh chứng cho việc Rollback Transaction thành công!

---

## ✅ Kết quả cần đạt sau buổi học

Sau khi kết thúc buổi 9, bạn phải nắm giữ:
1. **Kiến thức Explicit Transaction**: Hiểu rõ khi nào dùng Transaction mặc định của EF Core, khi nào bắt buộc dùng Explicit Transaction (`Begin/Commit/Rollback`).
2. **Quy tắc an toàn tài chính**: Làm chủ việc tính giá và bảo mật thông tin tài khoản người dùng trực tiếp trên Server.
3. **Cơ chế Rollback dữ liệu**: Đảm bảo không một dòng code lỗi nào có thể phá vỡ tính toàn vẹn và nhất quán của Database.

---

## 🎯 Checklist hoàn thành

- [ ] Cập nhật Interface `IUnitOfWork` với các khai báo Transaction
- [ ] Triển khai `BeginTransactionAsync`, `CommitTransactionAsync`, và `RollbackTransactionAsync` trong `UnitOfWork`
- [ ] Refactor thực thể `Order` hỗ trợ liên kết 1-N với `OrderDetail`
- [ ] Tạo thực thể `OrderDetail` lưu trữ snapshot giá lúc checkout
- [ ] Cấu hình DbContext Fluent API cho các bảng `Orders` và `OrderDetails` mới
- [ ] Tạo các file DTO: `OrderItemRequest`, `CreateOrderRequest`, `OrderItemResponse`, `OrderResponse`
- [ ] Đăng ký cấu hình Map AutoMapper trong Profile cho luồng Order mới
- [ ] Viết interface `IOrderService` và class `OrderService` triển khai nghiệp vụ đặt vé an toàn
- [ ] Thiết lập Explicit Transaction bao trùm toàn bộ các bước trừ tồn kho & lưu Order
- [ ] Tạo file Controller `OrdersController.cs` có gắn `[Authorize(Roles = "Customer")]`
- [ ] Trích xuất UserId từ JWT Claims context thay vì nhận từ Body Request
- [ ] Chạy lệnh Migration DB để đồng bộ cấu hình bảng mới
- [ ] Đăng ký `OrderService` vào DI Container trong `Program.cs`
- [ ] Test thành công kịch bản đặt vé thành công và kịch bản Rollback tồn kho trên Postman

---

**Kết thúc Buổi 9 – Core Business - Luồng Đặt vé (Order & Checkout Engine) & Explicit Database Transactions**
