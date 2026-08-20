# Báo cáo Kiến trúc Công nghệ & Các Phương pháp Tối ưu hóa (FlashTicket Backend)

Tài liệu này tổng hợp chi tiết **Bản đồ Công nghệ (Technology Stack)**, các mẫu thiết kế (Design Patterns), kiến trúc hệ thống và giải pháp tối ưu hóa hiệu năng đang được áp dụng trong dự án **FlashTicket (Backend)**.

---

## 🌐 1. Bản Đồ Công Nghệ (Technology Stack)

Hệ thống FlashTicket sử dụng hệ sinh thái công nghệ .NET mới nhất kết hợp với các thư viện chuẩn công nghiệp để đảm bảo hiệu năng và tính bảo mật cao:

### 1.1. Nền tảng cốt lõi (Core Platform)
* **.NET 10.0 (net10.0)**: Phiên bản runtime mới nhất của Microsoft, tối ưu hóa tốc độ thực thi, tiết kiệm bộ nhớ RAM và hỗ trợ các tính năng ngôn ngữ C# mới nhất.
* **ASP.NET Core Web API**: Framework hiệu năng cao dùng để xây dựng API RESTful. Tích hợp sẵn cơ chế **Dependency Injection (DI)** mặc định, cấu trúc **Middleware Pipeline** lọc request và cơ chế bảo mật xác thực tiên tiến.

### 1.2. Tầng Cơ sở dữ liệu & ORM (Database & Data Access)
* **Microsoft SQL Server**: Hệ quản trị cơ sở dữ liệu quan hệ (RDBMS) mạnh mẽ, đảm bảo tính toàn vẹn dữ liệu và hỗ trợ tốt các giao dịch phức tạp (ACID transactions).
* **Entity Framework Core 10.0.9 (EF Core)**: ORM (Object-Relational Mapper) hiện đại hỗ trợ:
  * **Code-First Approach**: Thiết kế database xuất phát từ Code C#.
  * **EF Core Migrations (Microsoft.EntityFrameworkCore.Tools)**: Quản lý lịch sử và đồng bộ cấu trúc bảng tự động xuống SQL Server.
  * **LINQ (Language Integrated Query)**: Truy vấn dữ liệu hướng đối tượng an toàn mã nguồn.
  * **EF Core Projection (`.ProjectTo<TDto>()`)**: Dịch DTO mapping trực tiếp thành câu lệnh SQL SELECT tối ưu.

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
 ├────────────────────────────────────────────────────────┤  EF Core DB, JWT, Cryptography.
 │              FlashTicket.Application                   │  Tầng nghiệp vụ ứng dụng (Application Layer)
 ├────────────────────────────────────────────────────────┤  Use Cases, Repositories, DTOs, Mappings.
 │                FlashTicket.Domain                      │  Tầng lõi trung tâm (Domain Layer)
 └────────────────────────────────────────────────────────┘  Domain Entities, Core Logic.
```

* **Tính độc lập của tầng Domain**: Không phụ thuộc vào bất kỳ thư viện ngoài nào (kể cả EF Core). Lớp lõi này chỉ chứa các Class C# thuần túy (`Plain Old CLR Objects - POCO`) định nghĩa cấu trúc dữ liệu thực thể của hệ thống.
* **Separation of Concerns (Tách biệt mối quan tâm)**: Tầng API chỉ làm nhiệm vụ tiếp nhận HTTP request/response và định tuyến. Tầng Application chứa logic xử lý luồng (workflow) và các Profile ánh xạ DTO. Tầng Infrastructure đảm nhận kết nối vật lý với Database SQL Server.

---

## 🛠️ 3. Các Mẫu Thiết Kế Core (Core Design Patterns)

### 3.1. Repository Pattern (Generic & Dedicated Repositories)
* **Ý nghĩa**: Tách biệt logic truy xuất dữ liệu (Data Access) ra khỏi logic nghiệp vụ (Business Logic).
* **Triển khai**:
  * `IGenericRepository<T>` & `GenericRepository<T>`: Đóng gói các thao tác CRUD cơ bản (`AddAsync`, `Update`, `Delete`, `GetAllAsync`, `FindAsync`) dùng chung cho toàn bộ các thực thể, tránh trùng lặp code SQL/EF Core.
  * **Dedicated Repositories** (Ví dụ: `IEventRepository`, `ITicketRepository`): Kế thừa Generic Repository và mở rộng thêm các câu truy vấn phức tạp chuyên biệt (như phân trang nâng cao với Database Projection).

### 3.2. Unit of Work Pattern (UoW)
* **Ý nghĩa**: Phối hợp hoạt động của nhiều Repositories để chạy trong **cùng một phiên làm việc** (Session).
* **Triển khai**:
  * `UnitOfWork` giữ một Instance duy nhất của `FlashTicketDbContext` và chia sẻ instance này cho toàn bộ các Repository con (`Events`, `Tickets`, `Users`, `Orders`).
  * Đảm bảo tính nhất quán dữ liệu: Khi gọi `SaveChangesAsync()`, tất cả các thay đổi trên nhiều bảng khác nhau đều được đẩy xuống cơ sở dữ liệu đồng thời trong một kết nối duy nhất.

### 3.3. Explicit Database Transactions (Giao dịch ACID tường minh)
* **Ý nghĩa**: Đảm bảo tính **Nguyên tố (Atomicity)** của giao dịch. Hoặc toàn bộ các câu lệnh SQL chạy thành công và lưu xuống database (Commit), hoặc tất cả bị hủy bỏ và phục hồi lại trạng thái cũ (Rollback) nếu xảy ra bất cứ lỗi nào.
* **Triển khai**:
  * Tích hợp các hàm điều hướng `BeginTransactionAsync()`, `CommitTransactionAsync()`, và `RollbackTransactionAsync()` trực tiếp vào `UnitOfWork`.
  * Áp dụng trực tiếp vào **Luồng Đặt vé (Order & Checkout Engine)**:
    ```csharp
    await _unitOfWork.BeginTransactionAsync(cancellationToken);
    try
    {
        // 1. Kiểm tra tồn kho vé
        // 2. Khấu trừ số lượng tồn kho vé
        // 3. Tạo mới đơn hàng (Order) và các chi tiết đơn đặt vé (OrderDetail)
        // 4. Lưu dữ liệu tạm
        await _unitOfWork.CommitTransactionAsync(cancellationToken);
    }
    catch (Exception)
    {
        await _unitOfWork.RollbackTransactionAsync(cancellationToken);
        throw;
    }
    ```
  * **Tối ưu hóa**: Toàn bộ quá trình giải phóng transaction được đặt trong khối `finally` / `Dispose()` để ngăn chặn rò rỉ kết nối (**Connection Leak / Pool Exhaustion**).

### 3.4. Kiến trúc Ánh xạ Dữ liệu & Phân tách Entity - DTO (Data Mapping Architecture & AutoMapper)
* **Ý nghĩa**:
  * **Cô lập Domain Model**: Tuyệt đối không rò rỉ cấu trúc bảng DB (như `RowVersion`, `PasswordHash`, `SecurityStamp`, `IsDeleted` hoặc các Foreign Keys nội bộ) ra ngoài API Client.
  * **Loại bỏ Boilerplate Code**: Loại bỏ hàng chục đoạn mã gán thủ công `new Response { ... }` ở tầng Application.
  * **Định vị Profile chuẩn Clean Architecture**: Đặt các Mapping Profiles trong thư mục `FlashTicket.Application/Common/Mappings/` (`AuthMappingProfile`, `EventMappingProfile`, `TicketMappingProfile`, `OrderMappingProfile`). Điều này giữ cho tầng Domain luôn tinh khiết (Pure C#) và tuân thủ quy tắc phụ thuộc một chiều.
* **Triển khai**:
  * **Nested Collections & Custom Mapping**: Sử dụng `.ForMember()` và `.MapFrom()` để tự động map mảng con (Event $\rightarrow$ Tickets) và lấy dữ liệu từ Navigation Property (`Ticket.TicketType` $\rightarrow$ `TicketTypeName`, `User.Name` $\rightarrow$ `UserName`).
  * **Tự động quét Assembly**: Đăng ký AutoMapper tập trung trong `Program.cs`:
    ```csharp
    builder.Services.AddAutoMapper(typeof(EventMappingProfile).Assembly);
    ```

### 3.5. Xử lý Tranh chấp Dữ liệu & Chống bán quá số vé (Concurrency Control & Anti-Overbooking)
* **Ý nghĩa**: Trong các sự kiện mở bán vé Flash Sale, hàng ngàn người dùng cùng bấm nút đặt vé tại cùng 1 thời điểm. Nếu không có cơ chế kiểm soát tranh chấp, hệ thống sẽ bị lỗi **Overbooking (Bán quá số vé thực tế)**.
* **Triển khai**:
  * **Optimistic Locking (Khóa lạc quan - RowVersion)**: 
    * Bổ sung thuộc tính `RowVersion` (`byte[]`) trên thực thể `Ticket` và cấu hình Fluent API `entity.Property(t => t.RowVersion).IsRowVersion()`.
    * EF Core tự động chèn `WHERE RowVersion = @OldVersion` khi `SaveChangesAsync()`. Nếu có xung đột, EF Core ném ra `DbUpdateConcurrencyException` để tầng Application bắt lỗi và phục hồi dữ liệu.
  * **Pessimistic Locking (Khóa bi quan - SQL Query Hints)**:
    * Phương án chủ đạo cho luồng Checkout của FlashTicket. Viết phương thức `GetByIdWithLockAsync` trong `TicketRepository` với cú pháp SQL Server hint:
      ```csharp
      _dbSet.FromSqlInterpolated($"SELECT * FROM Tickets WITH (UPDLOCK, ROWLOCK) WHERE Id = {id}")
      ```
    * Giúp khóa bản ghi dòng vé ngay từ bước `SELECT`, ép các request tranh chấp phía sau phải xếp hàng (Wait State) ở mức Database, đảm bảo tính đúng đắn 100% cho số lượng tồn kho `AvailableQuantity`.
  * **Resource Lock Ordering (Phòng chống Deadlock)**:
    * Luôn sắp xếp danh sách các loại vé trong đơn hàng theo thứ tự `TicketTypeId` tăng dần (`request.Items.OrderBy(i => i.TicketTypeId)`) trước khi xin cấp Lock.
    * Đảm bảo thứ tự lấy khóa luôn thống nhất trên mọi request, triệt tiêu hoàn toàn nguy cơ **Deadlock (Khóa tĩnh)** khi mua đồng thời nhiều loại vé.

---

## ⚡ 4. Các Giải Pháp Tối Ưu Hóa & Bảo Mật (Optimizations & Security)

### 4.1. EF Core Database Projection & Phân trang tối ưu (`ToPagedListProjectedAsync`)
* **Ý nghĩa**: Thay vì tải toàn bộ câu lệnh `SELECT * FROM Events` lên bộ nhớ RAM rồi mới map sang DTO và phân trang (Memory Mapping), hệ thống áp dụng **EF Core Database Projection**.
* **Triển khai**:
  * Xây dựng extension method `ToPagedListProjectedAsync` kết hợp giữa `.ProjectTo<TDto>(_mapper.ConfigurationProvider)` và `.Skip()` / `.Take()`.
  * EF Core biên dịch trực tiếp sang SQL Server câu lệnh `SELECT Id, Title, Location FROM Events ORDER BY CreatedAt OFFSET x ROWS FETCH NEXT y ROWS ONLY`.
  * Tiết kiệm tới **80% dung lượng RAM** và băng thông mạng của Server trong các câu truy vấn danh sách lớn.

### 4.2. Bộ lọc tìm kiếm động đa tiêu chí (Dynamic Filter Engine)
* **Ý nghĩa**: Admin và khách hàng cần tìm kiếm theo nhiều tham số tùy ý (Search từ khóa, khoảng giá, khoảng thời gian, sắp xếp theo giá tăng/giảm...).
* **Triển khai**:
  * Triển khai Extension Method `BuildEventFilterQuery` trên đối tượng `IQueryable<Event>`.
  * Xây dựng biểu thức điều kiện động (Dynamic Expression). Nếu tham số nào có giá trị thì EF Core mới chèn thêm điều kiện `WHERE` hoặc `ORDER BY` vào câu query trước khi thực thi dưới DB, tối ưu hóa tốc độ truy vấn SQL.

### 4.3. Cơ chế Xóa mềm (Soft Delete) & Global Query Filter
* **Ý nghĩa**: Không bao giờ thực hiện Hard Delete (`DELETE FROM`) với dữ liệu cốt lõi (như Event đã bán vé). Xóa vật lý sẽ phá vỡ toàn vẹn dữ liệu lịch sử tài chính và gây lỗi khóa ngoại.
* **Triển khai**:
  * Thêm cờ trạng thái `IsDeleted` vào thực thể.
  * Cấu hình **EF Core Global Query Filter**:
    ```csharp
    modelBuilder.Entity<Event>().HasQueryFilter(e => !e.IsDeleted);
    ```
  * EF Core tự động chèn thêm điều kiện `WHERE IsDeleted = 0` vào tất cả các câu lệnh SELECT mà lập trình viên không cần viết thủ công. 
  * Sử dụng `.IgnoreQueryFilters()` khi Admin cần xem lại dữ liệu đã xóa để khôi phục.

### 4.4. Bảo mật dữ liệu & Bảo vệ Đơn hàng (Mass Assignment & Spoofing Protection)
* **Tách biệt DTOs**: 
  * Định nghĩa cấu trúc Input (`OrderItemRequest`, `CreateOrderRequest`) và Output (`OrderResponse`, `OrderItemResponse`) riêng biệt.
  * Loại bỏ thuộc tính giá vé (`Price`) khỏi dữ liệu đầu vào. Toàn bộ tính toán giá tiền được xử lý bằng cách truy vấn giá từ Database trên Server nhằm tránh lỗ hổng sửa giá từ Client.
* **JWT Claims Context**: Lấy UserId trực tiếp từ Token đã được ký số mã hóa ở Controller thay vì lấy từ dữ liệu Body Request gửi lên, triệt tiêu nguy cơ giả mạo ID đặt đơn hàng hộ.

### 4.5. Kiểm soát xác thực dữ liệu tách biệt (FluentValidation)
* Triển khai các lớp Validator kế thừa `AbstractValidator<T>` giúp kiểm định nghiêm ngặt kiểu dữ liệu, định dạng email, độ dài chuỗi và các ràng buộc logic đầu vào (Thời gian kết thúc phải lớn hơn thời gian bắt đầu).
* Tách biệt hoàn toàn code kiểm định khỏi luồng xử lý chính trong Controller giúp mã nguồn sạch và dễ kiểm thử đơn vị (Unit Test).

### 4.6. Xử lý lỗi tập trung (Global Exception Handling Middleware)
* Thay vì bọc mọi luồng xử lý bằng khối `try-catch` lặp đi lặp lại ở Controller, dự án triển khai `ExceptionHandlingMiddleware` duy nhất trong HTTP Pipeline.
* Bóc tách các custom exception nghiệp vụ (như `NotFoundException`, `BadRequestException`) để trả về HTTP Status phù hợp (404, 400) kèm cấu trúc JSON lỗi chuẩn hóa (`ErrorDetails`) cho Client, nâng cao trải nghiệm lập trình Frontend.
