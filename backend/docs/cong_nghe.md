# Báo cáo Kiến trúc Công nghệ & Các Phương pháp Tối ưu hóa (FlashTicket Fullstack)

Tài liệu này tổng hợp chi tiết **Bản đồ Công nghệ (Technology Stack)**, các mẫu thiết kế (Design Patterns), kiến trúc hệ thống và giải pháp tối ưu hóa hiệu năng đang được áp dụng trong toàn bộ dự án **FlashTicket** (bao gồm cả Backend .NET và Frontend React).

---

## 🌐 1. Bản Đồ Công Nghệ (Technology Stack)

Hệ thống FlashTicket sử dụng hệ sinh thái công nghệ .NET mới nhất kết hợp với React SPA hiện đại và các thư viện chuẩn công nghiệp để đảm bảo hiệu năng, tính mở rộng và khả năng bảo mật cao:

### 1.1. Nền tảng cốt lõi Backend (Backend Core Platform)
* **.NET 10.0 (net10.0)**: Phiên bản runtime mới nhất của Microsoft, tối ưu hóa tốc độ thực thi, tiết kiệm bộ nhớ RAM và hỗ trợ các tính năng ngôn ngữ C# mới nhất.
* **ASP.NET Core Web API**: Framework hiệu năng cao dùng để xây dựng API RESTful. Tích hợp sẵn cơ chế **Dependency Injection (DI)** mặc định, cấu trúc **Middleware Pipeline** lọc request và cơ chế bảo mật xác thực tiên tiến.
* **Microsoft.Extensions.Hosting & BackgroundService**: Nền tảng quản lý các tác vụ xử lý ngầm định kỳ (Background Workers / Hosted Services) độc lập với vòng đời HTTP Request. Tích hợp `PeriodicTimer` hiện đại để quét và dọn dẹp hệ thống.
* **In-Memory Caching (`Microsoft.Extensions.Caching.Memory`)**: Cơ chế lưu trữ đệm trong bộ nhớ RAM máy chủ hiệu năng cao, dùng để quản lý vòng đời tạm thời của mã xác thực OTP (TTL 3 phút), đếm số lần thử (chống brute-force), cooldown gửi lại (60s) và cấp phát `ResetToken` (TTL 10 phút).

### 1.2. Tầng Cơ sở dữ liệu & ORM (Database & Data Access)
* **Microsoft SQL Server**: Hệ quản trị cơ sở dữ liệu quan hệ (RDBMS) mạnh mẽ, đảm bảo tính toàn vẹn dữ liệu và hỗ trợ tốt các giao dịch phức tạp (ACID transactions).
* **Entity Framework Core 10.0.9 (EF Core)**: ORM (Object-Relational Mapper) hiện đại hỗ trợ:
  * **Code-First Approach**: Thiết kế database xuất phát từ Code C#.
  * **EF Core Migrations (Microsoft.EntityFrameworkCore.Tools)**: Quản lý lịch sử và đồng bộ cấu trúc bảng tự động xuống SQL Server.
  * **IDesignTimeDbContextFactory**: Hỗ trợ EF Core CLI tự động tạo DbContext ở Design Time mà không bị lỗi Dependency Injection.
  * **LINQ (Language Integrated Query)**: Truy vấn dữ liệu hướng đối tượng an toàn mã nguồn.
  * **EF Core Projection (`.ProjectTo<TDto>()`)**: Dịch DTO mapping trực tiếp thành câu lệnh SQL SELECT tối ưu (bao gồm cả `.Min(t => t.Price)` để lấy giá khởi điểm).
  * **EF Core Server-Side Pagination (`ORDER BY ... OFFSET ... FETCH NEXT`)**: Phân trang 100% tại SQL Server qua `Skip/Take` trên `IQueryable`.

### 1.3. Bảo mật, Gửi thư & Xác thực (Security, Email & Cryptography)
* **BCrypt.Net-Next 4.2.0**: Thuật toán băm mật khẩu (Password Hashing) thích ứng an toàn nhất hiện nay. Sử dụng muối ngẫu nhiên (Salt) tự động để chống lại các cuộc tấn công Rainbow Table.
* **Microsoft.AspNetCore.Authentication.JwtBearer 10.0.10**: Cơ chế xác thực phi trạng thái (Stateless Authentication) dựa trên token JWT.
* **System.IdentityModel.Tokens.Jwt 8.19.2**: Thư viện dùng để khởi tạo, mã hóa và giải mã chữ ký số của Token JWT và IdToken Google ở tầng API.
* **System.Net.Mail & Gmail SMTP**: Cổng phát thư điện tử tự động qua giao thức SMTP (`smtp.gmail.com:587`, TLS) hỗ trợ gửi mã OTP định dạng HTML thương hiệu FlashTicket. Tích hợp cơ chế fallback ghi log Terminal phục vụ kiểm thử nhanh.

### 1.4. Nền tảng Client Frontend (Frontend Tech Stack)
* **React 19 & Vite 8**: Nền tảng xây dựng giao diện Single Page Application (SPA) với kiến trúc Module hóa hiện đại, Hot Module Replacement (HMR) tính bằng mili-giây và tối ưu bundle kích thước nhỏ.
* **TypeScript 5**: Đảm bảo an toàn kiểu dữ liệu tĩnh (Type Safety), loại bỏ lỗi runtime và đồng bộ 100% interfaces với các DTOs từ Backend .NET.
* **Zustand 5**: Thư viện quản lý State toàn cục (Global State Management) siêu nhẹ, loại bỏ boilerplate code phức tạp của Redux, tích hợp State Hydration tự động đồng bộ phiên từ `localStorage`.
* **jwt-decode 4**: Thư viện giải mã JWT Token phía Client, trích xuất an toàn các Claims và chuẩn hóa Microsoft URI Claim Role (`http://schemas.microsoft.com/ws/2008/06/identity/claims/role`).
* **Tailwind CSS v4 & Lucide React**: Hệ thống styling tiện ích và bộ icon chuẩn Design System `Ai_rule_UI.md`, sử dụng bảng màu thương hiệu tối giản: Emerald `#2DC275`, nền xám nhạt `#F7F7F7`, viền `#E4E4E7`.
* **Google Identity Services (GIS SDK)**: Đăng nhập Google One-Tap và Button thông qua Native Client SDK của Google (`accounts.google.com/gsi/client`), không phụ thuộc thư viện wrapper cồng kềnh.

### 1.5. Ánh xạ & Kiểm định dữ liệu (Data Mapping & Validation)
* **AutoMapper 12.0.1**: Ánh xạ tự động tập trung qua các Profile nằm ở `FlashTicket.Application/Common/Mappings/`. Hỗ trợ chiếu dữ liệu trực tiếp trên `IQueryable` trước khi truy vấn SQL Server.
* **FluentValidation 12.1.1**: Framework viết luật kiểm định đầu vào mạnh mẽ, thiết lập chính sách mật khẩu mạnh (Regex validation) tách biệt hoàn toàn khỏi Controller.

---

## 🗺️ 2. Kiến trúc Hệ thống (System Architecture)

### Clean Architecture (Onion Architecture) + Feature-Driven Frontend
Dự án được phân chia thành các tầng rõ rệt hoạt động theo nguyên lý **Phụ thuộc một chiều hướng vào tâm** (Dependency Rule) ở Backend và **Phân rã theo tính năng nghiệp vụ** ở Frontend:

```text
 ┌────────────────────────────────────────────────────────┐
 │            Frontend Client (React 19 + Vite 8)         │  Giao diện người dùng SPA (UI, Features, Stores, Pages)
 ├────────────────────────────────────────────────────────┤
 │                   FlashTicket.API                      │  Tầng ngoài cùng Backend (Presentation Layer)
 │                                                        │  Tiếp nhận HTTP request, AuthController, EventController.
 ├────────────────────────────────────────────────────────┤
 │             FlashTicket.Infrastructure                 │  Tầng hạ tầng (Infrastructure Layer)
 │                                                        │  EF Core DB, EmailService, BCrypt, Background Workers.
 ├────────────────────────────────────────────────────────┤
 │              FlashTicket.Application                   │  Tầng nghiệp vụ ứng dụng (Application Layer)
 │                                                        │  Use Cases, Repositories, DTOs, Mappings, Validators.
 ├────────────────────────────────────────────────────────┤
 │                FlashTicket.Domain                      │  Tầng lõi trung tâm (Domain Layer)
 │                                                        │  Domain Entities, Core Business Logic, Invariants.
 └────────────────────────────────────────────────────────┘
```

---

## 🛠️ 3. Các Mẫu Thiết Kế & Phương Pháp Kỹ Thuật Tiêu Biểu

### 3.1. Repository & Unit of Work Pattern (UoW)
* Tách biệt logic truy xuất dữ liệu (Data Access) ra khỏi logic nghiệp vụ (Business Logic).
* `UnitOfWork` chia sẻ chung một instance `FlashTicketDbContext` duy nhất cho toàn bộ các Repositories, bảo đảm tính toàn vẹn dữ liệu trong một transaction.

### 3.2. Explicit Database Transactions (Giao dịch ACID tường minh)
* Đảm bảo tính nguyên tố (Atomicity): Áp dụng cho Checkout Engine, Cancel Engine, Transfer Engine và Background Release Engine.

### 3.3. Xử lý Tranh chấp Dữ liệu & Chống bán quá số vé (Concurrency Control)
* **Pessimistic Locking (`WITH UPDLOCK, ROWLOCK`)**: Khóa bản ghi dòng vé ngay từ bước `SELECT`, ép các request tranh chấp phải xếp hàng.
* **Resource Lock Ordering**: Sắp xếp danh sách loại vé theo thứ tự `TicketId` tăng dần trước khi xin khóa, loại bỏ hoàn toàn nguy cơ Deadlock.

### 3.4. Vòng đời Hủy đơn & Quy tắc Cut-off 3 Ngày (Order Cancellation & 3-Day Cut-off Rule)
* Không cho phép hủy đơn hàng nếu thời điểm diễn ra sự kiện còn dưới 3 ngày (72 giờ) để bảo vệ đơn vị tổ chức.

### 3.5. Engine Chuyển Nhượng Vé An Toàn & Chống Phe Vé (Ticket Transfer & Anti-Scalping Engine)
* **Revoke & Regenerate QR Code**: Khi chuyển nhượng, hủy mã QR cũ và sinh mã QR mới hoàn toàn cho người nhận.
* **Anti-Scalping Constraint**: Khống chế mỗi chiếc vé chỉ được chuyển nhượng tối đa 1 - 2 lần để chống đầu cơ thổi giá.

### 3.6. Background Worker & PeriodicTimer (Unpaid Orders Timeout Engine)
* Quét định kỳ bằng `PeriodicTimer` để thu hồi vé của các đơn hàng quá hạn thanh toán mà không làm treo thread pool. Sử dụng `IServiceScopeFactory` giải quyết xung đột vòng đời giữa Singleton Worker và Scoped DbContext.

### 3.7. Bộ Khung Phân Trang & Sắp Xếp Động Chuẩn RESTful (RESTful Pagination & Dynamic Sorting Engine)
* **Boundary Safeguards (`PaginationParams`)**: Khống chế `PageSize` trong khoảng `[1, 50]` bằng `Math.Clamp` chống tràn RAM.
* **Dynamic Multi-criteria Sorting (`ApplySorting<T>`)**: Hỗ trợ sắp xếp đa tiêu chuẩn qua Query String (`?sortBy=price_desc,createdAt_asc`).
* **Whitelist Column Mapping Security**: Ánh xạ qua `Dictionary<string, Expression<Func<T, object>>>` Whitelist để loại bỏ cột rác và ngăn chặn triệt để SQL Injection.

### 3.8. Quản lý State Toàn cục & State Hydration (Zustand Auth Store) [MỚI BUỔI 16]
* **State Hydration**: Khi ứng dụng khởi động lại hoặc F5, `initializeAuth()` tự động đọc token từ `localStorage`, giải mã và phục hồi trạng thái người dùng tức thì.
* **Claim Role Normalization**: Tự động bóc tách và chuẩn hóa Claim Role của ASP.NET Core (`http://schemas.microsoft.com/ws/2008/06/identity/claims/role`) sang chuỗi ngắn gọn (`Admin` / `Customer`), tránh lỗi nhận diện sai role phía Client.

### 3.9. Route Guard & Phân tầng Tuyến đường (Protected Routes & RBAC) [MỚI BUỔI 16]
* Component `ProtectedRoute.tsx` kiểm tra đồng thời trạng thái `isAuthenticated` và danh sách quyền hạn `allowedRoles`.
* Nếu chưa đăng nhập: Điều hướng về `/login` và lưu `state: { from: location }` để tự động đưa người dùng quay lại đúng trang họ vừa bị chặn sau khi đăng nhập thành công.
* Nếu không đủ quyền: Điều hướng sang trang `UnauthorizedPage.tsx` (HTTP 403 Forbidden).

### 3.10. Hệ thống Khôi phục Mật khẩu Bảo mật Cao bằng Mã OTP (Email OTP State Machine) [MỚI BUỔI 16]
* **Sinh mã ngẫu nhiên an toàn**: Sử dụng `RandomNumberGenerator.GetInt32(100000, 1000000)` chuẩn mật mã học.
* **In-Memory Cache State Machine**:
  * Lưu mã OTP với thời hạn hiệu lực **3 phút**.
  * Giới hạn **tối đa 3 lần** nhập sai (nhập sai quá 3 lần tự động hủy mã).
  * **Cooldown 60 giây** chống spam gửi lại request liên tục.
* **Single-use ResetToken**: Khi OTP hợp lệ, cấp phát một `ResetToken` có thời hạn 10 phút, tách rời bước xác thực OTP với bước đổi mật khẩu, chống gian lận bypass xác thực.

### 3.11. Chính sách Mật khẩu Mạnh Đồng bộ Frontend - Backend [MỚI BUỔI 16]
* **Quy chuẩn bắt buộc**: Tối thiểu 8 ký tự, có ít nhất 1 chữ in hoa (A-Z), 1 chữ thường (a-z), 1 chữ số (0-9) và 1 ký tự đặc biệt.
* **Backend**: Kiểm định chặt chẽ bằng FluentValidation Regex trong `RegisterRequestValidator` và `ResetPasswordWithTokenRequestValidator`.
* **Frontend**: Component `PasswordStrengthMeter` tính điểm và đổi màu thanh tiến trình trực quan, hiển thị checklist thời gian thực và khóa nút bấm khi chưa đủ chuẩn.

### 3.12. Tìm kiếm Debounce & URL là Nguồn Chân lý Duy nhất (URL as Single Source of Truth) [MỚI BUỔI 17]
* **Custom Hook `useDebounce`**: Trì hoãn 400ms sau khi người dùng ngừng gõ phím mới kích hoạt request tìm kiếm, giảm tới 95% số lượng request không cần thiết xuống máy chủ.
* **Single Source of Truth**: Đồng bộ hai chiều giữa bộ lọc `EventFilterBar` và `useSearchParams`. Toàn bộ trạng thái tìm kiếm, lọc giá, sắp xếp và số trang đều nằm trên URL, cho phép F5 hoặc chia sẻ link mà không mất trạng thái lọc.

### 3.13. Phòng chống Giật Khung hình Layout (Zero Cumulative Layout Shift - CLS) [MỚI BUỔI 17]
* Sử dụng `EventCardSkeleton` có cùng tỉ lệ khung hình 16:9 với thẻ sự kiện thật để lấp đầy giao diện trong quá trình tải API, mang lại trải nghiệm người dùng mượt mà theo chuẩn Google Web Vitals.

### 3.14. Tự động Tính toán Giá vé Khởi điểm (Database Projection Min Price) [MỚI BUỔI 17]
* Trong AutoMapper `EventMappingProfile`, cấu hình `.ForMember(dest => dest.MinPrice, opt => opt.MapFrom(src => src.Tickets.Min(t => (decimal?)t.Price)))`.
* EF Core tự động dịch biểu thức LINQ thành câu lệnh SQL con `(SELECT MIN([t].[Price]) FROM [Tickets] AS [t] WHERE [e].[Id] = [t].[EventId])`, tính toán giá vé khởi điểm chính xác 100% từ Database mà không làm chậm hiệu năng.

---

## ⚡ 4. Các Giải Pháp Tối Ưu Hóa & Bảo Mật Nâng Cao

### 4.1. EF Core Database Projection & Phân trang tối ưu
* Đảm bảo 100% thao tác phân trang và sắp xếp diễn ra tại SQL Server thông qua mệnh đề `ORDER BY ... OFFSET ... FETCH NEXT` trước khi nạp dữ liệu lên RAM Server.
* Áp dụng `.ProjectTo<TDto>()` trực tiếp trên `IQueryable` trước khi phân trang, tiết kiệm tới 80% RAM và băng thông mạng giữa DB Server và Web Server.

### 4.2. Cơ chế Xóa mềm (Soft Delete) & Global Query Filter
* Cấu hình `modelBuilder.Entity<Event>().HasQueryFilter(e => !e.IsDeleted)` tự động thêm `WHERE IsDeleted = 0` vào mọi câu lệnh SELECT.

### 4.3. Xử lý Lỗi Tập trung & Chuẩn hóa Thông báo Người dùng
* **Backend**: `ExceptionHandlingMiddleware` bóc tách `ValidationException`, `BadRequestException`, `NotFoundException`, `ForbiddenException` thành JSON chuẩn HTTP Status Codes.
* **Frontend**: `axiosClient.ts` Response Interceptor bắt lỗi tập trung, ghi log kỹ thuật vào Developer Console (`F12`) và hiển thị thông điệp tiếng Việt nhã nhặn, tự nhiên tới người dùng cuối (loại bỏ hoàn toàn các thuật ngữ kỹ thuật như 404, Endpoint, Port, Web API).
