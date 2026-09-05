# Báo cáo Kiến trúc Công nghệ & Các Phương pháp Tối ưu hóa (FlashTicket Backend)

Tài liệu này tổng hợp chi tiết **Bản đồ Công nghệ (Technology Stack)**, các mẫu thiết kế (Design Patterns), kiến trúc hệ thống và giải pháp tối ưu hóa hiệu năng đang được áp dụng trong dự án **FlashTicket (Backend)**.

---

## 🌐 1. Bản Đồ Công Nghệ (Technology Stack)

Hệ thống FlashTicket sử dụng hệ sinh thái công nghệ .NET mới nhất kết hợp với các thư viện chuẩn công nghiệp để đảm bảo hiệu năng và tính bảo mật cao:

### 1.1. Nền tảng cốt lõi (Core Platform)
* **.NET 10.0 (net10.0)**: Phiên bản runtime mới nhất của Microsoft, tối ưu hóa tốc độ thực thi, tiết kiệm bộ nhớ RAM và hỗ trợ các tính năng ngôn ngữ C# mới nhất.
* **ASP.NET Core Web API**: Framework hiệu năng cao dùng để xây dựng API RESTful. Tích hợp sẵn cơ chế **Dependency Injection (DI)** mặc định, cấu trúc **Middleware Pipeline** lọc request và cơ chế bảo mật xác thực tiên tiến.
* **Microsoft.Extensions.Hosting & BackgroundService**: Nền tảng quản lý các tác vụ xử lý ngầm định kỳ (Background Workers / Hosted Services) độc lập với vòng đời HTTP Request. Tích hợp `PeriodicTimer` hiện đại để quét và dọn dẹp hệ thống.

### 1.2. Tầng Cơ sở dữ liệu & ORM (Database & Data Access)
* **Microsoft SQL Server**: Hệ quản trị cơ sở dữ liệu quan hệ (RDBMS) mạnh mẽ, đảm bảo tính toàn vẹn dữ liệu và hỗ trợ tốt các giao dịch phức tạp (ACID transactions).
* **Entity Framework Core 10.0.9 (EF Core)**: ORM (Object-Relational Mapper) hiện đại hỗ trợ:
  * **Code-First Approach**: Thiết kế database xuất phát từ Code C#.
  * **EF Core Migrations (Microsoft.EntityFrameworkCore.Tools)**: Quản lý lịch sử và đồng bộ cấu trúc bảng tự động xuống SQL Server (`AddOrderCancellationFields`, `AddTicketItemAndTransferHistory`).
  * **IDesignTimeDbContextFactory**: Hỗ trợ EF Core CLI tự động tạo DbContext ở Design Time mà không bị lỗi Dependency Injection.
  * **LINQ (Language Integrated Query)**: Truy vấn dữ liệu hướng đối tượng an toàn mã nguồn.
  * **EF Core Projection (`.ProjectTo<TDto>()`)**: Dịch DTO mapping trực tiếp thành câu lệnh SQL SELECT tối ưu.
  * **EF Core Server-Side Pagination (`ORDER BY ... OFFSET ... FETCH NEXT`)**: Phân trang 100% tại SQL Server qua `Skip/Take` trên `IQueryable`.

### 1.3. Bảo mật & Xác thực (Security & Cryptography)
* **BCrypt.Net-Next 4.2.0**: Thuật toán băm mật khẩu (Password Hashing) thích ứng an toàn nhất hiện nay. Sử dụng muối ngẫu nhiên (Salt) tự động để chống lại các cuộc tấn công Rainbow Table.
* **Microsoft.AspNetCore.Authentication.JwtBearer 10.0.10**: Cơ chế xác thực phi trạng thái (Stateless Authentication) dựa trên token JWT.
* **System.IdentityModel.Tokens.Jwt 8.19.2**: Thư viện dùng để khởi tạo, mã hóa và giải mã chữ ký số của Token JWT ở tầng API.

### 1.4. Ánh xạ & Kiểm định dữ liệu (Data Mapping & Validation)
* **AutoMapper 12.0.1 (kèm mở rộng DI)**: Thư viện ánh xạ tự động (Object-to-Object mapping) giữa thực thể database (Entity) và DTOs. Tự động chuyển đổi dữ liệu tập trung qua các Profile nằm ở thư mục `FlashTicket.Application/Common/Mappings/`.
* **AutoMapper QueryableExtensions**: Hỗ trợ chiếu dữ liệu trực tiếp trên `IQueryable` trước khi truy vấn SQL Server, tối ưu RAM và CPU.
* **FluentValidation 12.1.1 (kèm mở rộng DI)**: Framework hỗ trợ viết luật kiểm định đầu vào (Validation Rules) bằng cú pháp Fluent mạnh mẽ và tách biệt hoàn toàn khỏi Controller/Business logic.

### 1.5. Tài liệu hóa API (Documentation)
* **Microsoft.AspNetCore.OpenApi 10.0.8**: Tích hợp chuẩn OpenAPI để tự động sinh tài liệu mô tả đặc tả API, hỗ trợ kết nối với Swagger UI giúp lập trình viên Frontend hoặc Tester dễ dàng chạy thử API.

---

## 🗺️ 2. Kiến trúc Hệ thống (System Architecture)

### Clean Architecture (Onion Architecture)
Dự án được phân chia thành 4 tầng rõ rệt hoạt động theo nguyên lý **Phụ thuộc một chiều hướng vào tâm** (Dependency Rule):

```text
 ┌────────────────────────────────────────────────────────┐
 │                   FlashTicket.API                      │  Tầng ngoài cùng (Presentation Layer)
 ├────────────────────────────────────────────────────────┤  Tiếp nhận HTTP request & trả response.
 │             FlashTicket.Infrastructure                 │  Tầng hạ tầng (Infrastructure Layer)
 ├────────────────────────────────────────────────────────┤  EF Core DB, JWT, Cryptography, Background Workers.
 │              FlashTicket.Application                   │  Tầng nghiệp vụ ứng dụng (Application Layer)
 ├────────────────────────────────────────────────────────┤  Use Cases, Repositories, DTOs, Mappings.
 │                FlashTicket.Domain                      │  Tầng lõi trung tâm (Domain Layer)
 └────────────────────────────────────────────────────────┘  Domain Entities, Core Logic, Invariants.
```

* **Tính độc lập của tầng Domain**: Không phụ thuộc vào bất kỳ thư viện ngoài nào (kể cả EF Core). Lớp lõi này chỉ chứa các Class C# thuần túy (`Plain Old CLR Objects - POCO`) định nghĩa cấu trúc dữ liệu thực thể của hệ thống.
* **Separation of Concerns (Tách biệt mối quan tâm)**: Tầng API chỉ làm nhiệm vụ tiếp nhận HTTP request/response và định tuyến. Tầng Application chứa logic xử lý luồng (workflow) và các Profile ánh xạ DTO. Tầng Infrastructure đảm nhận kết nối vật lý với Database SQL Server và thực thi các Hosted Background Workers.

---

## 🛠️ 3. Các Mẫu Thiết Kế Core (Core Design Patterns)

### 3.1. Repository Pattern (Generic & Dedicated Repositories)
* **Ý nghĩa**: Tách biệt logic truy xuất dữ liệu (Data Access) ra khỏi logic nghiệp vụ (Business Logic).
* **Triển khai**:
  * `IGenericRepository<T>` & `GenericRepository<T>`: Đóng gói các thao tác CRUD cơ bản (`AddAsync`, `Update`, `Delete`, `GetAllAsync`, `FindAsync`, `GetQueryable`) dùng chung cho toàn bộ các thực thể.
  * **Dedicated Repositories**: (`IEventRepository`, `ITicketRepository`, `IOrderRepository`, `ITicketItemRepository`, `ITicketTransferHistoryRepository`): Kế thừa Generic Repository và mở rộng thêm các câu truy vấn phức tạp chuyên biệt (như `GetByIdWithLockAsync`, `GetByIdWithDetailsAsync`, `GetExpiredPendingOrdersAsync`).

### 3.2. Unit of Work Pattern (UoW)
* **Ý nghĩa**: Phối hợp hoạt động của nhiều Repositories để chạy trong **cùng một phiên làm việc** (Session).
* **Triển khai**:
  * `UnitOfWork` giữ một Instance duy nhất của `FlashTicketDbContext` và chia sẻ instance này cho toàn bộ các Repository con (`Events`, `Tickets`, `Users`, `Orders`, `TicketItems`, `TicketTransferHistories`).
  * Đảm bảo tính nhất quán dữ liệu: Khi gọi `SaveChangesAsync()`, tất cả các thay đổi trên nhiều bảng khác nhau đều được đẩy xuống cơ sở dữ liệu đồng thời trong một kết nối duy nhất.

### 3.3. Explicit Database Transactions (Giao dịch ACID tường minh)
* **Ý nghĩa**: Đảm bảo tính **Nguyên tố (Atomicity)** của giao dịch. Hoặc toàn bộ các câu lệnh SQL chạy thành công và lưu xuống database (Commit), hoặc tất cả bị hủy bỏ và phục hồi lại trạng thái cũ (Rollback) nếu xảy ra bất cứ lỗi nào.
* **Triển khai**:
  * Tích hợp các hàm điều hướng `BeginTransactionAsync()`, `CommitTransactionAsync()`, và `RollbackTransactionAsync()` trực tiếp vào `UnitOfWork`.
  * Áp dụng trực tiếp vào **Luồng Đặt vé (Checkout Engine)**, **Luồng Hủy đơn hoàn kho (Cancel Engine)**, **Luồng Chuyển nhượng vé (Transfer Engine)**, và **Luồng Thu hồi vé hết hạn tự động (Background Release Engine)**.

### 3.4. Kiến trúc Ánh xạ Dữ liệu & Phân tách Entity - DTO (Data Mapping Architecture & AutoMapper)
* **Ý nghĩa**: Cô lập Domain Model, loại bỏ Boilerplate Code và tự động ánh xạ dữ liệu qua các Mapping Profiles ở `FlashTicket.Application/Common/Mappings/` (`AuthMappingProfile`, `EventMappingProfile`, `TicketMappingProfile`, `OrderMappingProfile`).

### 3.5. Xử lý Tranh chấp Dữ liệu & Chống bán quá số vé (Concurrency Control & Anti-Overbooking)
* **Pessimistic Locking (Khóa bi quan - SQL Query Hints)**:
  * Phương án chủ đạo cho chiều Mua vé, chiều Hủy vé và chiều Thu hồi vé tự động. Phương thức `GetByIdWithLockAsync` trong `TicketRepository` với cú pháp SQL Server hint `WITH (UPDLOCK, ROWLOCK)` giúp khóa bản ghi dòng vé ngay từ bước `SELECT`, ép các request tranh chấp phía sau phải xếp hàng.
* **Resource Lock Ordering (Phòng chống Deadlock)**:
  * Luôn sắp xếp danh sách các loại vé trong đơn hàng theo thứ tự `TicketId` tăng dần (`order.OrderDetails.OrderBy(d => d.TicketId)`) trước khi xin cấp Lock, triệt tiêu hoàn toàn nguy cơ **Deadlock (Khóa tĩnh)**.

### 3.6. Vòng đời Hủy đơn & Quy tắc Cut-off 3 Ngày (Order Cancellation & 3-Day Cut-off Rule)
* **Ý nghĩa**: Bảo vệ tính đối xứng trong Inventory và ngăn đọng vé rác sát giờ diễn.
* **Triển khai**:
  * Domain Method `Order.Cancel(reason)` đóng gói kiểm tra trạng thái (không hủy đơn đã Cancelled hoặc Expired).
  * Business Invariant: `Event.StartTime.AddDays(-3) > DateTime.UtcNow`. Bị chặn ném `BadRequestException` nếu người dùng cố tình hủy vé trong vòng 3 ngày (72 giờ) trước giờ diễn sự kiện.

### 3.7. Engine Chuyển Nhượng Vé An Toàn & Chống Phe Vé (Ticket Transfer & Anti-Scalping Engine)
* **Ý nghĩa**: Loại bỏ hoàn toàn hành vi lừa đảo gửi ảnh chụp màn hình mã QR, cấp phép chuyển nhượng chính chủ sang Email người đi hộ.
* **Revoke & Regenerate QR Code Pattern**:
  * Khi chuyển nhượng, hệ thống lập tức **vô hiệu hóa mã QR cũ** và **sinh mã QR mới hoàn toàn** (`Guid.NewGuid().ToString()`) cho người nhận.
* **Anti-Scalping Constraint**:
  * Khống chế mỗi chiếc vé cá thể `TicketItem` chỉ được chuyển nhượng tối đa **1 hoặc 2 lần** (`TransferCount <= MaxAllowedTransfers = 2`). Ngăn phe vé găm hàng chuyển nhượng lòng vòng qua nhiều tài khoản để tăng giá vé.

### 3.8. EF Core Design Time DbContext Factory Pattern (`IDesignTimeDbContextFactory<T>`)
* **Ý nghĩa**: Xây dựng `FlashTicketDbContextFactory` ở tầng Infrastructure giúp công cụ EF Core CLI tự động phát hiện `DbContext` khi chạy `dotnet ef migrations` mà không bị lỗi Dependency Injection.

### 3.9. Bộ Khung Phân Trang & Sắp Xếp Động Chuẩn RESTful (RESTful Pagination & Dynamic Sorting Engine)
* **Ý nghĩa**: Xây dựng bộ khung phân trang và sắp xếp động tái sử dụng cấp hệ thống cho mọi Query API (`/api/events`, `/api/orders/my-orders`).
* **Boundary Safeguards (`PaginationParams`)**:
  * Khai báo C# `record PaginationParams(int PageIndex = 1, int PageSize = 10)` tự động khống chế `Math.Clamp(PageSize, 1, 50)`, triệt hạ nguy cơ tấn công Denial of Service / RAM Exhaustion do request ác ý đòi lấy 1,000,000 dòng dữ liệu một lúc.
* **Dynamic Multi-criteria Sorting (`ApplySorting<T>`)**:
  * Hỗ trợ truyền chuỗi sắp xếp đa tiêu chuẩn qua Query String (ví dụ: `?sortBy=price_desc,createdAt_asc`).
  * Tự động tách dấu phẩy `,` và suffix `_desc`/`_asc` chuyển đổi thành các mệnh đề LINQ `OrderBy`/`ThenBy`/`OrderByDescending`/`ThenByDescending`.
* **Whitelist Column Mapping Security**:
  * Bắt buộc ánh xạ qua `Dictionary<string, Expression<Func<T, object>>>` Whitelist. Tự động loại bỏ các tham số rác hoặc tên cột không hợp lệ (như `sortBy=hack_database`), ngăn chặn tuyệt đối các cuộc tấn công SQL Injection và lỗi rò rỉ Schema DB (`500 Internal Server Error`).
* **Deterministic Fallback Ordering**:
  * Tự động cấu hình Fallback Sort theo cột duy nhất (`CreatedAt` hoặc `Id`) khi chuỗi sort rỗng hoặc tất cả các cột không hợp lệ, giải quyết triệt để lỗi "nhảy bản ghi lộn xộn giữa các trang" trong SQL Server.

### 3.10. Kiến trúc Periodic Background Worker & DI Scope Resolution (`BackgroundService` & `PeriodicTimer`) [MỚI BUỔI 14]
* **Ý nghĩa**: Tự động giải phóng kho vé bị giam lỏng đối với các đơn hàng `Pending` quá thời hạn giữ chỗ (Unpaid Orders Timeout Engine).
* **Background Worker & PeriodicTimer**:
  * Khởi tạo `ExpiredOrderCleanupWorker` kế thừa `BackgroundService` chạy ngầm độc lập với HTTP Request pipeline, sử dụng `PeriodicTimer` quét định kỳ (mỗi 30s / 1m) mà không gây trôi thời gian hay đọng thread.
* **DI Scope Resolution Pattern (`IServiceScopeFactory`)**:
  * Giải quyết triệt để xung đột vòng đời Dependency Injection (**Singleton Worker vs Scoped DbContext/Service**).
  * Trong mỗi chu kỳ lặp, Worker tự khởi tạo Scope ngắn hạn bằng `using var scope = _scopeFactory.CreateScope()`, resolve `IOrderService` và tự động giải phóng (Dispose) `DbContext` ngay khi hoàn tất.
* **Lock Ordering & Transaction Safety**:
  * Kết hợp **Explicit Database Transaction** + **Pessimistic Locking (`WITH UPDLOCK, ROWLOCK`)** + **Resource Lock Ordering (`.OrderBy(TicketId)`)** để hoàn trả `AvailableQuantity` và chuyển trạng thái `Order.MarkAsExpired()` một cách an toàn, chống race condition và triệt tiêu Deadlock.

---

## ⚡ 4. Các Giải Pháp Tối Ưu Hóa & Bảo Mật (Optimizations & Security)

### 4.1. EF Core Database Projection & Phân trang tối ưu (`ToPagedListAsync` & `ToPagedListProjectedAsync`)
* Đảm bảo 100% thao tác phân trang và sắp xếp diễn ra tại SQL Server thông qua mệnh đề `ORDER BY ... OFFSET ... FETCH NEXT` trước khi nạp dữ liệu lên RAM Server bằng `.ToListAsync()`.
* Áp dụng `.Select()` DTO hoặc `.ProjectTo<TDto>()` trực tiếp trên `IQueryable` trước khi phân trang, tiết kiệm tới 80% RAM và băng thông mạng giữa DB Server và Web Server (đã bao gồm projection chi tiết `Details` cho danh sách đơn hàng).

### 4.2. Bộ lọc tìm kiếm động đa tiêu chí (Dynamic Filter Engine)
* Xây dựng biểu thức điều kiện động `BuildEventFilterQuery` lọc linh hoạt theo SearchTerm, FromDate, ToDate kết hợp với `ApplySorting`.

### 4.3. Cơ chế Xóa mềm (Soft Delete) & Global Query Filter
* Cấu hình `modelBuilder.Entity<Event>().HasQueryFilter(e => !e.IsDeleted)` tự động thêm `WHERE IsDeleted = 0` vào mọi câu lệnh SELECT. Dùng `.IgnoreQueryFilters()` cho Admin khi tra cứu báo cáo tài chính.

### 4.4. Bảo mật dữ liệu & Phân quyền JWT Claims Context
* Lấy `UserId` và `Role` trực tiếp từ `User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")` và `User.IsInRole("Admin")` thay vì tin tưởng dữ liệu Client gửi lên Body.
* Tự động kiểm tra quyền sở hữu đơn hàng / vé trong `OrderService` và `TicketService`. Ném `ForbiddenException` (HTTP 403) nếu cố tình can thiệp tài nguyên của người dùng khác.

### 4.5. Xử lý lỗi tập trung nâng cao (Global Exception Handling Middleware)
* Middleware bóc tách và phân loại custom exceptions tự động:
  * `ValidationException` $\rightarrow$ HTTP 400 Bad Request
  * `BadRequestException` / `InvalidOperationException` $\rightarrow$ HTTP 400 Bad Request
  * `NotFoundException` $\rightarrow$ HTTP 404 Not Found
  * `ForbiddenException` $\rightarrow$ HTTP 403 Forbidden
  * Lỗi không xác định $\rightarrow$ HTTP 500 Internal Server Error (che giấu StackTrace ở môi trường Production).
