# Cấu trúc thư mục dự án FlashTicket (Backend)

Dự án **FlashTicket** được thiết kế theo **Clean Architecture (Onion Architecture)**. Đây là kiến trúc phân tầng hình củ hành giúp tách biệt rõ ràng các nhiệm vụ (Separation of Concerns), giúp hệ thống dễ dàng mở rộng, bảo trì và viết Unit Test.

---

## 🗺️ Sơ đồ cấu trúc thư mục (Directory Tree)

```text
backend/
├── docs/                                  # Thư mục lưu trữ tài liệu hướng dẫn học tập theo từng buổi
│   ├── Buoi_4_Exception_Handling.md
│   ├── Buoi_5_Authentication_JWT.md
│   ├── Buoi_6_Authorization_FluentValidation.md
│   └── thumuc.md                          # Tài liệu cấu trúc thư mục (File này)
│
├── FlashTicket.Domain/                    # TẦNG DOMAIN: Tầng cốt lõi nhất, chứa thực thể nghiệp vụ của hệ thống
│   ├── Entities/                          # Thực thể Database (User, Event, Ticket, Order...)
│   └── FlashTicket.Domain.csproj
│
├── FlashTicket.Application/               # TẦNG APPLICATION: Chứa logic nghiệp vụ ứng dụng và các Interfaces định nghĩa
│   ├── DTOs/                              # Các đối tượng vận chuyển dữ liệu (Data Transfer Objects)
│   │   ├── AuthDtos.cs
│   │   ├── EventDtos.cs
│   │   └── TicketDtos.cs
│   ├── Validators/                        # Bộ quy tắc kiểm tra dữ liệu đầu vào (FluentValidation)
│   │   ├── RegisterRequestValidator.cs
│   │   ├── CreateEventRequestValidator.cs
│   │   └── CreateTicketRequestValidator.cs
│   ├── Repositories/                      # Khai báo các Interface truy vấn (IUnitOfWork, IGenericRepository)
│   ├── Security/                          # Khai báo các Interface bảo mật (IPasswordHasher, IJwtTokenGenerator)
│   ├── Exceptions/                        # Định nghĩa Custom Exceptions & cấu trúc lỗi chuẩn hóa (ErrorDetails)
│   └── FlashTicket.Application.csproj
│
├── FlashTicket.Infrastructure/            # TẦNG INFRASTRUCTURE: Hiện thực hóa các interface, kết nối DB & thư viện ngoài
│   ├── Repositories/                      # Triển khai chi tiết truy vấn DB (UnitOfWork, GenericRepository)
│   ├── Security/                          # Triển khai thuật toán băm mật khẩu BCrypt, sinh JWT Token
│   ├── Migrations/                        # File sinh tự động từ EF Core để đồng bộ cấu trúc bảng xuống SQL Server
│   ├── FlashTicketDbContext.cs            # EF Core Database Context cấu hình kết nối DB
│   └── FlashTicket.Infrastructure.csproj
│
└── FlashTicket.API/                       # TẦNG API: Cổng giao tiếp ngoài (Presentation Layer), nhận request & trả response
    ├── Controllers/                       # Nơi định nghĩa các endpoints RESTful API tiếp nhận HTTP Request
    │   ├── AuthController.cs
    │   ├── EventController.cs
    │   └── CheckController.cs
    ├── Middlewares/                       # Bộ lọc HTTP Request Pipeline (ExceptionHandlingMiddleware)
    ├── Properties/                        # Cấu hình môi trường chạy local (launchSettings.json)
    ├── appsettings.json                   # File cấu hình biến môi trường (Connection String, JWT Secrets)
    ├── Program.cs                         # Điểm khởi chạy của ứng dụng, cấu hình DI Container & Middleware
    └── FlashTicket.API.csproj
```

---

## 🔑 Giải thích chi tiết mục đích từng tầng (Layers)

### 1. FlashTicket.Domain (Core Layer)
* **Mục đích**: Chứa các quy tắc nghiệp vụ cốt lõi (Enterprise Business Rules).
* **Đặc điểm**: Đây là tầng trong cùng và độc lập nhất. Nó **tuyệt đối không tham chiếu (reference)** đến bất kỳ tầng nào khác hay thư viện bên ngoài (như EF Core, Web API...).
* **Thành phần**:
  * `Entities`: Định nghĩa cấu trúc bảng dưới dạng các Class C# đại diện cho thực thể trong đời thực (`User.cs`, `Event.cs`, `Ticket.cs`, `Order.cs`).

### 2. FlashTicket.Application (Core Layer)
* **Mục đích**: Chứa logic luồng công việc (Application Business Rules / Use Cases).
* **Đặc điểm**: Chỉ phụ thuộc vào tầng `Domain`. Nó định nghĩa **CÁI GÌ** hệ thống sẽ làm, thông qua các Interface, nhưng không quan tâm **LÀM NHƯ THẾ NÀO**.
* **Thành phần**:
  * `DTOs`: Chứa các bản ghi `record` đóng gói dữ liệu gửi từ client lên (`Request`) hoặc trả từ server về (`Response`).
  * `Validators`: Chứa bộ quy tắc kiểm định dữ liệu đầu vào (Ví dụ: Email phải có `@`, giá vé phải `> 0`).
  * `Repositories` / `Security`: Định nghĩa các Interface giao tiếp. Ví dụ: định nghĩa hàm `HashPassword` nhưng không cần biết thuật toán băm là gì (sẽ được tầng Infrastructure thực hiện).
  * `Exceptions`: Chứa các class định nghĩa lỗi nghiệp vụ (như `NotFoundException`, `BadRequestException`).

### 3. FlashTicket.Infrastructure (Outer Layer)
* **Mục đích**: Triển khai chi tiết phần cứng, kết nối cơ sở dữ liệu và tích hợp các thư viện bên thứ ba (External Concerns).
* **Đặc điểm**: Phụ thuộc vào tầng `Application` và `Domain`.
* **Thành phần**:
  * `FlashTicketDbContext`: Cầu nối trực tiếp với Database SQL Server sử dụng Entity Framework Core.
  * `Repositories`: Hiện thực hóa chi tiết cách lưu/truy vấn dữ liệu từ SQL Server (SQL queries, SaveChanges).
  * `Security`: Nơi cài đặt thuật toán băm thực tế (như dùng thư viện BCrypt.Net) và tạo chữ ký số JWT.
  * `Migrations`: Quản lý lịch sử thay đổi cấu trúc bảng của database.

### 4. FlashTicket.API (Entry Point Layer)
* **Mục đích**: Là giao diện tương tác với thế giới bên ngoài (Presentation Layer). Tiếp nhận HTTP request từ Client (Frontend / Postman) và trả về HTTP response tương ứng.
* **Đặc điểm**: Phụ thuộc vào `Application` và `Infrastructure`.
* **Thành phần**:
  * `Controllers`: Điều hướng request đến đúng hàm xử lý và trả về mã HTTP Status phù hợp (200, 400, 401, 403, 404...).
  * `Middlewares`: Các bộ lọc chạy xuyên suốt vòng đời của một request. Ví dụ: `ExceptionHandlingMiddleware` tự động bắt lỗi hệ thống và trả về JSON chuẩn cho Client.
  * `Program.cs`: File khởi chạy chính. Thực hiện đăng ký các dịch vụ vào DI Container (Dependency Injection) và cấu hình thứ tự chạy của các Middleware (như Authentication, Authorization).
