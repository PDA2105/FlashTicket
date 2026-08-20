# Cấu trúc thư mục dự án FlashTicket (Backend)

Dự án **FlashTicket** được thiết kế theo **Clean Architecture (Onion Architecture)**. Đây là kiến trúc phân tầng hình củ hành giúp tách biệt rõ ràng các nhiệm vụ (Separation of Concerns), giúp hệ thống dễ dàng mở rộng, bảo trì và viết Unit Test.

---

## 🗺️ Sơ đồ cấu trúc thư mục (Directory Tree)

```text
backend/
├── docs/                                  # Thư mục lưu trữ tài liệu hướng dẫn học tập và kiến trúc
│   ├── Buoi_4_Exception_Handling.md
│   ├── Buoi_5_Authentication_JWT.md
│   ├── Buoi_6_Authorization_FluentValidation.md
│   ├── Buoi_7_Core_Domain_Event_Ticket.md
│   ├── Buoi_8_Complete_Events_Management.md
│   ├── Buoi_9_Order_Checkout_Transactions.md
│   ├── Buoi_10_Race_Condition_Concurrency_Control.md # Giáo trình xử lý Concurrency & chống Overbooking
│   ├── Buoi_11_Data_Mapping_Architecture_AutoMapper.md # Giáo trình Data Mapping Architecture & Projection
│   ├── cong_nghe.md  # Báo cáo Kiến trúc Công nghệ & Các Phương pháp Tối ưu hóa
│   └── thumuc.md     # Tài liệu cấu trúc thư mục
│
├── FlashTicket.Domain/      # TẦNG DOMAIN: Tầng cốt lõi nhất, chứa thực thể nghiệp vụ của hệ thống
│   ├── Entities/            # Thực thể Database 
│   │   ├── Event.cs
│   │   ├── Ticket.cs                      
│   │   ├── User.cs
│   │   ├── Order.cs
│   │   └── OrderDetail.cs
│   └── FlashTicket.Domain.csproj
│
├── FlashTicket.Application/     # TẦNG APPLICATION: Chứa logic nghiệp vụ ứng dụng và các Interfaces định nghĩa
│   ├── Common/                  # Các thành phần dùng chung tầng Application
│   │   ├── Mappings/            # Quản lý các Profile ánh xạ dữ liệu (AutoMapper Profiles)
│   │   │   ├── AuthMappingProfile.cs   # Map User -> UserDto, AuthResponse
│   │   │   ├── EventMappingProfile.cs  # Map Event <-> EventResponse
│   │   │   ├── TicketMappingProfile.cs # Map Ticket <-> TicketTypeResponse
│   │   │   └── OrderMappingProfile.cs  # Map Order -> OrderResponse (UserName), OrderDetail -> OrderItemResponse
│   │   └── Extensions/          # Tiện ích mở rộng dữ liệu
│   │       └── IQueryableExtensions.cs # Phân trang Projection (.ProjectTo) 
│   ├── DTOs/                    # Các đối tượng vận chuyển dữ liệu
│   │   ├── Events/           # Nhóm DTOs liên quan đến nghiệp vụ Event & Ticket
│   │   │   ├── CreateEventRequest.cs
│   │   │   ├── CreateTicketInEventRequest.cs
│   │   │   ├── EventResponse.cs
│   │   │   ├── EventSummaryResponse.cs
│   │   │   ├── TicketResponse.cs
│   │   │   └── EventQueryParameters.cs
│   │   ├── Orders/        # Nhóm DTOs liên quan đến nghiệp vụ Đặt vé & Checkout
│   │   │   ├── OrderItemRequest.cs
│   │   │   ├── CreateOrderRequest.cs
│   │   │   ├── OrderItemResponse.cs
│   │   │   └── OrderResponse.cs  # DTO chứa OrderId, UserName, TotalPrice, Status, Details
│   │   ├── AuthDtos.cs   # UserDto, AuthResponse, LoginRequest, RegisterRequest
│   │   ├── TicketDtos.cs     # CreateTicketRequest, TicketTypeResponse
│   │   └── PagedResult.cs      # Lớp generic chứa dữ liệu phân trang dùng chung
│   ├── Validators/     # Bộ quy tắc kiểm tra dữ liệu đầu vào
│   │   ├── RegisterRequestValidator.cs
│   │   ├── CreateEventRequestValidator.cs
│   │   └── CreateTicketRequestValidator.cs
│   ├── Repositories/   # Khai báo các Interface truy vấn 
│   ├── Services/       # Chứa interfaces và lớp triển khai nghiệp vụ cụ thể
│   │   ├── IEventService.cs
│   │   ├── EventService.cs
│   │   ├── IOrderService.cs
│   │   └── OrderService.cs                
│   ├── Security/       # Khai báo các Interface bảo mật 
│   ├── Exceptions/     # Định nghĩa Custom Exceptions & cấu trúc lỗi chuẩn hóa 
│   └── FlashTicket.Application.csproj
│
├── FlashTicket.Infrastructure/     # TẦNG INFRASTRUCTURE: Hiện thực hóa các interface, kết nối DB & thư viện ngoài
│   ├── Repositories/     # Triển khai chi tiết truy vấn DB (EventRepository, OrderRepository...)
│   ├── Extensions/       # Tiện ích mở rộng hạ tầng (EventQueryExtensions...)
│   │   └── QueryableExtensions.cs
│   ├── Security/         # Triển khai thuật toán băm mật khẩu BCrypt, sinh JWT Token
│   ├── Migrations/       # File sinh tự động từ EF Core 
│   ├── FlashTicketDbContext.cs  # EF Core DbContext 
│   └── FlashTicket.Infrastructure.csproj
│
└── FlashTicket.API/   # TẦNG API: Cổng giao tiếp ngoài, nhận request & trả response
    ├── Controllers/                       # Nơi định nghĩa các endpoints RESTful API tiếp nhận HTTP Request
    │   ├── AuthController.cs
    │   ├── EventController.cs
    │   ├── OrdersController.cs            # Controller xử lý checkout đơn hàng (hỗ trợ /api/orders và /api/orders/checkout)
    │   └── CheckController.cs
    ├── Middlewares/                       # Bộ lọc HTTP Request Pipeline (ExceptionHandlingMiddleware)
    ├── Properties/                        # Cấu hình môi trường chạy local (launchSettings.json)
    ├── appsettings.json                   # File cấu hình biến môi trường (Connection String, JWT Secrets)
    ├── Program.cs                         # Điểm khởi chạy của ứng dụng, cấu hình DI Container (AutoMapper Scanning) & Middleware
    └── FlashTicket.API.csproj
```

---

## 🔑 Giải thích chi tiết mục đích từng tầng (Layers)

### 1. FlashTicket.Domain (Core Layer)
* **Mục đích**: Chứa các quy tắc nghiệp vụ cốt lõi (Enterprise Business Rules).
* **Đặc điểm**: Đây là tầng trong cùng và độc lập nhất. Nó **tuyệt đối không tham chiếu (reference)** đến bất kỳ tầng nào khác hay thư viện bên ngoài (như EF Core, Web API...).
* **Thành phần**:
  * `Entities`: Định nghĩa cấu trúc bảng dưới dạng các Class C# đại diện cho thực thể trong đời thực (`User.cs`, `Event.cs`, `Ticket.cs`, `Order.cs`, `OrderDetail.cs`).

### 2. FlashTicket.Application (Core Layer)
* **Mục đích**: Chứa logic luồng công việc (Application Business Rules / Use Cases).
* **Đặc điểm**: Chỉ phụ thuộc vào tầng `Domain`. Nó định nghĩa **CÁI GÌ** hệ thống sẽ làm, thông qua các Interface, nhưng không quan tâm **LÀM NHƯ THẾ NÀO**.
* **Thành phần**:
  * `Common/Mappings`: Quản lý các Profile ánh xạ dữ liệu tập trung (`AuthMappingProfile`, `EventMappingProfile`, `TicketMappingProfile`, `OrderMappingProfile`).
  * `Common/Extensions`: Tiện ích mở rộng LINQ (`IQueryableExtensions` chứa hàm `ToPagedListProjectedAsync` phục vụ Database Projection).
  * `DTOs`: Chứa các bản ghi `record` hoặc `class` đóng gói dữ liệu gửi từ client lên (`Request`) hoặc trả từ server về (`Response`) cùng các lớp bọc phân trang như `PagedResult`.
  * `Validators`: Chứa bộ quy tắc kiểm định dữ liệu đầu vào (Ví dụ: Email phải có `@`, giá vé phải `> 0`).
  * `Services`: Triển khai trực tiếp logic luồng công việc nghiệp vụ của ứng dụng (`EventService`, `OrderService`), điều phối luồng dữ liệu.
  * `Repositories` / `Security`: Định nghĩa các Interface giao tiếp. Ví dụ: định nghĩa hàm `HashPassword` nhưng không cần biết thuật toán băm là gì (sẽ được tầng Infrastructure thực hiện).
  * `Exceptions`: Chứa các class định nghĩa lỗi nghiệp vụ (như `NotFoundException`, `BadRequestException`).

### 3. FlashTicket.Infrastructure (Outer Layer)
* **Mục đích**: Triển khai chi tiết phần cứng, kết nối cơ sở dữ liệu và tích hợp các thư viện bên thứ ba (External Concerns).
* **Đặc điểm**: Phụ thuộc vào tầng `Application` và `Domain`.
* **Thành phần**:
  * `FlashTicketDbContext`: Cầu nối trực tiếp với Database SQL Server sử dụng Entity Framework Core.
  * `Repositories`: Hiện thực hóa chi tiết cách lưu/truy vấn dữ liệu từ SQL Server (SQL queries, SaveChanges, Pessimistic Locking với UPDLOCK/ROWLOCK).
  * `Extensions`: Tiện ích mở rộng hạ tầng (như `EventQueryExtensions` xây dựng query động theo SearchTerm, FromDate, ToDate, SortBy).
  * `Security`: Nơi cài đặt thuật toán băm thực tế (như dùng thư viện BCrypt.Net) và tạo chữ ký số JWT.
  * `Migrations`: Quản lý lịch sử thay đổi cấu trúc bảng của database.

### 4. FlashTicket.API (Entry Point Layer)
* **Mục đích**: Là giao diện tương tác với thế giới bên ngoài (Presentation Layer). Tiếp nhận HTTP request từ Client (Frontend / Postman) và trả về HTTP response tương ứng.
* **Đặc điểm**: Phụ thuộc vào `Application` và `Infrastructure`.
* **Thành phần**:
  * `Controllers`: Điều hướng request đến đúng hàm xử lý và trả về mã HTTP Status phù hợp (200, 201, 400, 401, 403, 404...).
  * `Middlewares`: Các bộ lọc chạy xuyên suốt vòng đời của một request. Ví dụ: `ExceptionHandlingMiddleware` tự động bắt lỗi hệ thống và trả về JSON chuẩn cho Client.
  * `Program.cs`: File khởi chạy chính. Thực hiện đăng ký các dịch vụ vào DI Container (Dependency Injection, tự động quét AutoMapper Profiles qua Assembly) và cấu hình thứ tự chạy của các Middleware (như Authentication, Authorization).
