# Cấu trúc thư mục dự án FlashTicket (Backend)

Dự án **FlashTicket** được thiết kế theo mô hình **Clean Architecture (Onion Architecture)** giúp phân tách rõ ràng nhiệm vụ giữa các tầng, nâng cao tính bảo trì, mở rộng và khả năng kiểm thử.

---

## 🗺️ Sơ đồ cấu trúc thư mục (Directory Tree)

```text
backend/
├── docs/         # Tài liệu hướng dẫn, giáo trình buổi học & kiến trúc hệ thống
│   ├── lession/        # Giáo trình và lộ trình chi tiết từng buổi học (Buổi 1 -> 14)
│   ├── cong_nghe.md    # Báo cáo Kiến trúc Công nghệ & Các Mẫu thiết kế Tối ưu
│   └── thumuc.md       # Tài liệu tổng quan Cấu trúc thư mục
│
├── FlashTicket.Domain/        # TẦNG DOMAIN: Lõi thực thể nghiệp vụ (Entities)
│   └── Entities/     # Chứa các class POCO (User, Event, Ticket, Order, TicketItem...)
│
├── FlashTicket.Application/  # TẦNG APPLICATION: Logic nghiệp vụ ứng dụng & Use Cases
│   ├── Common/
│   │   ├── Extensions/  # QueryableExtensions.cs (ApplySorting & ToPagedListAsync)
│   │   ├── Mappings/    # Các Profile ánh xạ dữ liệu AutoMapper
│   │   └── Models/      # PaginationParams.cs (Clamp PageSize = 50)
│   ├── DTOs/     # PagedResult.cs, DTOs Event, Order, Ticket...
│   ├── Exceptions/    # Custom Exceptions (NotFoundException, ForbiddenException...)
│   ├── Repositories/   # Interfaces truy vấn (IGenericRepository, IOrderRepository...)
│   └── Services/    # Xử lý Use Cases chính (OrderService, TicketService, EventService...)
│
├── FlashTicket.Infrastructure/  # TẦNG INFRASTRUCTURE: Kết nối Database SQL Server, Background Workers & Thư viện ngoài
│   ├── Extensions/    
│   │   └── EventQueryExtensions.cs (BuildEventFilterQuery với Whitelist)
│   ├── Migrations/    # Lịch sử thay đổi cơ sở dữ liệu EF Core
│   ├── Repositories/   # Triển khai truy vấn dữ liệu thực tế (GenericRepository, OrderRepository...)
│   ├── Security/     # Triển khai băm mật khẩu BCrypt & tạo Token JWT
│   ├── Workers/      # Background Jobs chạy ngầm (ExpiredOrderCleanupWorker.cs)
│   ├── FlashTicketDbContext.cs  # DbContext kết nối SQL Server
│   └── FlashTicketDbContextFactory.cs # Design-time Factory hỗ trợ EF Core CLI
│
└── FlashTicket.API/     # TẦNG API: Tiếp nhận HTTP Request & trả về Response
    ├── Controllers/     # RESTful API Endpoints (AuthController, EventController, OrdersController...)
    ├── Middlewares/     # Middleware Pipeline (ExceptionHandlingMiddleware)
    └── Program.cs     # File khởi chạy chính & Đăng ký DI Container (HostedServices)
```

---

## 🔑 Giải thích chi tiết mục đích từng tầng (Layers)

### 1. FlashTicket.Domain (Core Layer)
* **Mục đích**: Chứa các quy tắc nghiệp vụ cốt lõi (Enterprise Business Rules).
* **Thành phần tiêu biểu**:
  * `OrderStatus.cs`: Quản lý tập trung các trạng thái hợp lệ của đơn hàng (`Pending`, `Paid`, `Cancelled`, `Expired`).
  * `Order.cs`: Đóng gói các phương thức nghiệp vụ Domain như `.Cancel(reason)` và `.MarkAsExpired()` theo mô hình Rich Domain Model.
  * `TicketItem.cs`: Quản lý vòng đời từng chiếc vé cá thể, mã QR ngẫu nhiên và đóng gói logic `.TransferTo()` khống chế lượt chuyển nhượng chống phe vé.
  * `TicketTransferHistory.cs`: Lưu vết nhật ký chuyển nhượng vé (Audit Trail).

### 2. FlashTicket.Application (Core Layer)
* **Mục đích**: Chứa logic luồng công việc (Application Business Rules / Use Cases), DTOs và Extensions tái sử dụng.
* **Thành phần tiêu biểu**:
  * `Common/Models/PaginationParams.cs`: Record nhận tham số phân trang chuẩn hóa, tự động clamp `PageSize` trong khoảng `[1, 50]` bằng `Math.Clamp` để chống tràn RAM Server.
  * `Common/Extensions/QueryableExtensions.cs`: Chứa `ApplySorting<T>` (sắp xếp động đa tiêu chí qua Whitelist Map) và `ToPagedListAsync<T>` (phân trang 100% tại SQL Server).
  * `DTOs/PagedResult.cs`: Nâng cấp Metadata phân trang bổ sung `HasPreviousPage` và `HasNextPage`.
  * `Services/OrderService.cs`: Bổ sung `GetMyOrdersAsync` (phân trang lịch sử đơn hàng), `CancelOrderAsync` (hủy đơn hoàn kho 3 ngày) và `ReleaseExpiredOrdersAsync` (thu hồi vé tồn kho của các đơn hàng quá hạn giữ chỗ).
  * `Services/EventService.cs`: Tích hợp Dynamic Sorting & Phân trang cho danh sách sự kiện công khai.

### 3. FlashTicket.Infrastructure (Outer Layer)
* **Mục đích**: Triển khai chi tiết phần cứng, kết nối cơ sở dữ liệu EF Core, Background Workers và các extension truy vấn.
* **Thành phần tiêu biểu**:
  * `Workers/ExpiredOrderCleanupWorker.cs`: Worker chạy ngầm định kỳ (BackgroundService) tự động quét và thu hồi kho vé cho các đơn hàng `Pending` hết hạn thanh toán, sử dụng `IServiceScopeFactory` để tạo DI Scope riêng an toàn.
  * `Repositories/OrderRepository.cs`: Triển khai `GetExpiredPendingOrdersAsync` với EF Core Eager Loading (`Include` / `ThenInclude`) lấy chi tiết đơn hàng quá hạn.
  * `Repositories/GenericRepository.cs`: Bổ sung `GetQueryable()` cung cấp `_dbSet.AsNoTracking().AsQueryable()` hỗ trợ LINQ projection & paging ở tầng Application.
  * `Extensions/EventQueryExtensions.cs`: Tích hợp `ApplySorting` với `EventColumnMap` Whitelist (`title`, `starttime`, `location`, `createdat`, `price`).
  * `FlashTicketDbContextFactory.cs`: Hỗ trợ EF Core CLI tự động phát hiện DbContext khi migration mà không bị lỗi Dependency Injection.

### 4. FlashTicket.API (Entry Point Layer)
* **Mục đích**: Điểm giao tiếp HTTP RESTful với Frontend/Client.
* **Thành phần tiêu biểu**:
  * `OrdersController.cs`: Bổ sung endpoint `GET /api/orders/my-orders?pageIndex=1&pageSize=5&sortBy=totalPrice_desc,createdAt_asc` trả về lịch sử mua hàng phân trang.
  * `EventController.cs`: Endpoint `GET /api/events` hỗ trợ lọc, sắp xếp động và phân trang công khai.
  * `TicketsController.cs`: Endpoint `POST /api/tickets/transfer` chuyển nhượng vé sang Email người đi hộ.
  * `Program.cs`: Đăng ký DI Container và Background Worker (`builder.Services.AddHostedService<ExpiredOrderCleanupWorker>()`).
