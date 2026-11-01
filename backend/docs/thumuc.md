# Cấu trúc thư mục dự án FlashTicket (Fullstack Architecture)

Dự án **FlashTicket** được thiết kế theo mô hình **Clean Architecture (Onion Architecture)** cho Backend và **Feature-Driven Architecture (Kiến trúc theo tính năng)** cho Frontend, giúp phân tách rõ ràng nhiệm vụ giữa các tầng, nâng cao tính bảo trì, mở rộng và khả năng kiểm thử.

---

## 🗺️ Sơ đồ cấu trúc thư mục (Directory Tree)

```text
FlashTicket/
├── backend/
│   ├── docs/                         # Tài liệu kiến trúc, công nghệ & giáo trình buổi học
│   │   ├── lession/                  # Giáo trình chi tiết từng buổi học (Buổi 1 -> 17)
│   │   ├── cong_nghe.md              # Báo cáo Kiến trúc Công nghệ & Các Mẫu thiết kế Tối ưu
│   │   └── thumuc.md                 # Tài liệu tổng quan Cấu trúc thư mục dự án
│   │
│   ├── FlashTicket.Domain/           # TẦNG DOMAIN: Lõi thực thể nghiệp vụ (Entities)
│   │   └── Entities/                 # Class POCO (User, Event, Ticket, Order, TicketItem...)
│   │
│   ├── FlashTicket.Application/     # TẦNG APPLICATION: Logic nghiệp vụ, DTOs & Use Cases
│   │   ├── Common/
│   │   │   ├── Extensions/           # QueryableExtensions.cs (ApplySorting & ToPagedListAsync)
│   │   │   ├── Mappings/             # Profile AutoMapper (Auth, Event, Order, Ticket Mapping)
│   │   │   └── Models/               # PaginationParams.cs (Clamp PageSize = [1, 50])
│   │   ├── DTOs/                     # DTOs Auth (Login, Register, OTP), Event (MinPrice), Order, Ticket...
│   │   ├── Exceptions/               # Custom Exceptions (NotFoundException, ForbiddenException...)
│   │   ├── Repositories/              # Interfaces truy vấn (IUnitOfWork, IEventRepository...)
│   │   ├── Services/                 # Interfaces dịch vụ nghiệp vụ (IEmailService, IEventService...)
│   │   └── Validators/               # FluentValidation (Register & ResetPassword Validators)
│   │
│   ├── FlashTicket.Infrastructure/   # TẦNG INFRASTRUCTURE: Database SQL Server, Workers & Dịch vụ ngoài
│   │   ├── Extensions/               # EventQueryExtensions.cs (BuildEventFilterQuery)
│   │   ├── Migrations/               # Lịch sử Migration cơ sở dữ liệu EF Core
│   │   ├── Repositories/              # Triển khai truy vấn dữ liệu thực tế (Generic, Order, Event...)
│   │   ├── Security/                 # Triển khai băm mật khẩu BCrypt & tạo Token JWT
│   │   ├── Services/                 # EmailService.cs (Gửi thư OTP qua Gmail SMTP)
│   │   ├── Workers/                  # Background Jobs chạy ngầm (ExpiredOrderCleanupWorker.cs)
│   │   ├── FlashTicketDbContext.cs   # DbContext kết nối SQL Server
│   │   └── FlashTicketDbContextFactory.cs # Design-time Factory hỗ trợ EF Core CLI
│   │
│   └── FlashTicket.API/              # TẦNG API: Tiếp nhận HTTP Request & trả về Response
│       ├── Controllers/              # RESTful API Endpoints (AuthController, EventController, OrdersController...)
│       ├── Middlewares/              # Middleware Pipeline (ExceptionHandlingMiddleware)
│       ├── appsettings.json          # Cấu hình ConnectionString, JWT Secret & EmailSettings (Gmail SMTP)
│       └── Program.cs                # File khởi chạy chính, Cấu hình CORS, MemoryCache & DI Container
│
└── frontend/                         # CLIENT FRONTEND: Single Page Application (React 19 + Vite 8)
    ├── src/
    │   ├── api/                      # Cấu hình Axios Client tập trung
    │   │   └── axiosClient.ts        # Tự động đính kèm JWT Bearer và bóc tách lỗi thân thiện tiếng Việt
    │   ├── components/               # Components dùng chung toàn hệ thống
    │   │   ├── common/
    │   │   │   ├── ProtectedRoute.tsx # Route Guard bảo vệ tuyến đường theo Role-based (Customer, Admin)
    │   │   │   └── Pagination.tsx     # Phân trang thông minh tự động trượt trang mượt mà
    │   │   └── layout/
    │   │       ├── Navbar.tsx         # Thanh điều hướng (Logo, Search, Profile, Role Badge, Đăng xuất)
    │   │       └── Footer.tsx         # Chân trang thông tin nền tảng FlashTicket
    │   ├── features/                 # Các Module tính năng phân rã theo Domain (Feature-Driven)
    │   │   ├── auth/                 # Module Xác thực, Đăng nhập, Đăng ký & Bảo mật
    │   │   │   ├── api/authApi.ts     # Gọi API Login, Register, GoogleLogin, Send/Verify OTP, ResetPassword
    │   │   │   ├── components/
    │   │   │   │   ├── GoogleSignInButton.tsx    # Nút đăng nhập Google tích hợp native GIS SDK
    │   │   │   │   └── PasswordStrengthMeter.tsx # Thanh đo độ mạnh mật khẩu và checklist tiêu chuẩn
    │   │   │   ├── pages/
    │   │   │   │   ├── LoginPage.tsx             # Trang đăng nhập kết hợp Google & Local State
    │   │   │   │   ├── RegisterPage.tsx          # Trang đăng ký với kiểm soát mật khẩu mạnh
    │   │   │   │   ├── ForgotPasswordPage.tsx    # Luồng khôi phục mật khẩu 4 bước qua OTP Email
    │   │   │   │   └── UnauthorizedPage.tsx      # Trang lỗi 403 Forbidden phân quyền
    │   │   │   ├── stores/authStore.ts           # Zustand Store quản lý User, Token, Role & State Hydration
    │   │   │   └── types/auth.types.ts           # TypeScript interfaces xác thực, claims & DTOs
    │   │   └── events/               # Module Khám phá & Catalog Sự kiện
    │   │       ├── api/eventApi.ts               # Gọi API lấy danh sách sự kiện phân trang và chi tiết
    │   │       ├── components/
    │   │       │   ├── EventCard.tsx             # Thẻ sự kiện tỉ lệ 16:9, hiển thị ngày giờ & giá thật từ DB
    │   │       │   ├── EventCardSkeleton.tsx     # Skeleton loading UI chống giật khung hình (CLS)
    │   │       │   └── EventFilterBar.tsx        # Thanh lọc đa tiêu chí, Debounce search & đồng bộ URL
    │   │       ├── pages/HomePage.tsx            # Trang chủ tích hợp Hero banner, FilterBar, Grid, Pagination
    │   │       └── types/event.types.ts          # TypeScript interfaces khớp DTOs Event Backend
    │   ├── hooks/                    # Custom React Hooks
    │   │   └── useDebounce.ts        # Hook trì hoãn cập nhật giá trị (400ms) tối ưu tìm kiếm
    │   ├── routes/AppRoutes.tsx      # Cấu hình phân tầng tuyến đường (Public, Customer, Admin)
    │   └── App.tsx                   # Điểm nạp Auth State, Toaster và khung bố cục ứng dụng
    └── package.json                  # Dependencies (react, react-router-dom, zustand, jwt-decode, lucide-react)
```

---

## 🔑 Giải thích chi tiết mục đích từng tầng & thành phần tiêu biểu

### 1. FlashTicket.Domain (Core Layer)
* **Mục đích**: Chứa các quy tắc nghiệp vụ cốt lõi (Enterprise Business Rules) độc lập hoàn toàn với framework bên ngoài.
* **Thành phần tiêu biểu**:
  * `OrderStatus.cs`: Quản lý tập trung các trạng thái hợp lệ của đơn hàng (`Pending`, `Paid`, `Cancelled`, `Expired`).
  * `Order.cs`: Đóng gói các phương thức nghiệp vụ Domain như `.Cancel(reason)` và `.MarkAsExpired()` theo mô hình Rich Domain Model.
  * `TicketItem.cs`: Quản lý vòng đời từng chiếc vé cá thể, mã QR ngẫu nhiên và đóng gói logic `.TransferTo()` khống chế lượt chuyển nhượng chống phe vé.
  * `TicketTransferHistory.cs`: Lưu vết nhật ký chuyển nhượng vé (Audit Trail).

### 2. FlashTicket.Application (Core Layer)
* **Mục đích**: Chứa logic luồng công việc (Application Business Rules / Use Cases), DTOs, Mappings và Validators.
* **Thành phần tiêu biểu**:
  * `DTOs/AuthDtos.cs`: Định nghĩa các DTOs xác thực: `SendOtpRequest`, `VerifyOtpRequest`, `VerifyOtpResponse`, `ResetPasswordWithTokenRequest`, `GoogleLoginRequest`.
  * `DTOs/Events/EventSummaryResponse.cs`: Bổ sung thuộc tính `MinPrice` trả về giá vé khởi điểm thấp nhất phục vụ hiển thị trên Catalog.
  * `Common/Mappings/EventMappingProfile.cs`: Cấu hình ánh xạ tự động `MinPrice` từ bảng vé: `.ForMember(dest => dest.MinPrice, opt => opt.MapFrom(src => src.Tickets.Min(t => (decimal?)t.Price)))`.
  * `Validators/RegisterRequestValidator.cs` & `ResetPasswordWithTokenRequestValidator.cs`: Thực thi chính sách mật khẩu mạnh (tối thiểu 8 ký tự, có chữ hoa, chữ thường, số, ký tự đặc biệt).
  * `Services/IEmailService.cs`: Hợp đồng dịch vụ gửi Email thông báo và OTP xác thực.
  * `Common/Extensions/QueryableExtensions.cs`: Chứa `ApplySorting<T>` (sắp xếp động đa tiêu chí qua Whitelist Map) và `ToPagedListAsync<T>` (phân trang 100% tại SQL Server).

### 3. FlashTicket.Infrastructure (Outer Layer)
* **Mục đích**: Triển khai chi tiết phần cứng, kết nối cơ sở dữ liệu EF Core, Background Workers và dịch vụ Email bên ngoài.
* **Thành phần tiêu biểu**:
  * `Services/EmailService.cs`: Hiện thực gửi email qua Gmail SMTP (`smtp.gmail.com:587`, TLS) với template HTML thương hiệu FlashTicket và chế độ in mã OTP ra Terminal phục vụ test nhanh.
  * `Workers/ExpiredOrderCleanupWorker.cs`: Worker chạy ngầm định kỳ (BackgroundService) tự động quét và thu hồi kho vé cho các đơn hàng `Pending` hết hạn thanh toán, sử dụng `IServiceScopeFactory` tạo DI Scope riêng an toàn.
  * `Repositories/EventRepository.cs`: Triển khai truy vấn danh sách sự kiện phân trang và projection `.ToPagedListProjectedAsync` trực tiếp xuống SQL Server.
  * `Repositories/OrderRepository.cs`: Triển khai `GetExpiredPendingOrdersAsync` với EF Core Eager Loading (`Include` / `ThenInclude`) lấy chi tiết đơn hàng quá hạn.
  * `FlashTicketDbContextFactory.cs`: Hỗ trợ EF Core CLI tự động phát hiện DbContext khi migration mà không bị lỗi Dependency Injection.

### 4. FlashTicket.API (Entry Point Layer)
* **Mục đích**: Điểm giao tiếp HTTP RESTful tiếp nhận yêu cầu từ Frontend và trả về JSON chuẩn hóa.
* **Thành phần tiêu biểu**:
  * `Controllers/AuthController.cs`:
    * `POST /api/auth/register`: Đăng ký tài khoản kiểm tra chính sách mật khẩu mạnh.
    * `POST /api/auth/login`: Đăng nhập cấp JWT Token.
    * `POST /api/auth/google-login`: Đăng nhập Google xác thực IdToken và tự động tạo User Customer.
    * `POST /api/auth/forgot-password/send-otp`: Sinh OTP ngẫu nhiên 6 chữ số, lưu `IMemoryCache` 3 phút, rate-limit 60s và gửi email.
    * `POST /api/auth/forgot-password/verify-otp`: Kiểm tra OTP, giới hạn tối đa 3 lần thử, cấp `ResetToken` 10 phút.
    * `POST /api/auth/forgot-password/reset-password`: Đổi mật khẩu mới kèm xác thực `ResetToken`.
  * `Controllers/EventController.cs`: `GET /api/events` hỗ trợ lọc theo từ khóa, khoảng giá, sắp xếp động và phân trang.
  * `Program.cs`: Cấu hình CORS cho Vite Client, kích hoạt `AddMemoryCache()`, đăng ký `IEmailService`, Authentication JWT Bearer và Middleware Pipeline.

### 5. Frontend Client (Single Page Application Layer)
* **Mục đích**: Cung cấp giao diện tương tác người dùng hiện đại, tốc độ cao theo chuẩn Design System `Ai_rule_UI.md`.
* **Thành phần tiêu biểu**:
  * `stores/authStore.ts`: Quản lý trạng thái đăng nhập toàn cục bằng Zustand, giải mã Role từ JWT claims của ASP.NET Core (`http://schemas.microsoft.com/ws/2008/06/identity/claims/role`) và tự động phục hồi phiên (`initializeAuth`).
  * `components/common/ProtectedRoute.tsx`: Route Guard phân tầng bảo vệ tuyến đường theo danh sách `allowedRoles`, tự động lưu `state.from` để chuyển hướng người dùng quay lại trang trước sau khi đăng nhập.
  * `components/common/Pagination.tsx`: Thanh phân trang thông minh hiển thị số bản ghi thực tế, hỗ trợ di chuyển giữa các trang với cuộn màn hình mượt mà.
  * `features/auth/components/PasswordStrengthMeter.tsx`: Component đo lường độ mạnh mật khẩu trực quan kèm checklist tiêu chí bảo mật, tự động khóa nút gửi khi chưa đủ điều kiện.
  * `features/events/components/EventFilterBar.tsx`: Thanh lọc đa năng tích hợp Custom Hook `useDebounce(searchTerm, 400)` và đồng bộ hai chiều với URL Search Params.
  * `features/events/components/EventCardSkeleton.tsx`: Giao diện Skeleton Loading tỉ lệ 16:9 chống giật layout (Cumulative Layout Shift) trong khi chờ fetch API.
  * `api/axiosClient.ts`: Axios Instance tự động đính kèm `Bearer Token`, chuẩn hóa thông báo lỗi thân thiện 100% tiếng Việt và ẩn hoàn toàn thuật ngữ kỹ thuật khỏi người dùng.
