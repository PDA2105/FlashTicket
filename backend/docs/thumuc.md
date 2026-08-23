# Cấu trúc thư mục dự án FlashTicket (Backend)

Dự án **FlashTicket** được thiết kế theo mô hình **Clean Architecture (Onion Architecture)** giúp phân tách rõ ràng nhiệm vụ giữa các tầng, nâng cao tính bảo trì, mở rộng và khả năng kiểm thử.

---

## 🗺️ Sơ đồ cấu trúc thư mục (Directory Tree)

```text
backend/
├── docs/         # Tài liệu hướng dẫn, giáo trình buổi học & kiến trúc hệ thống
│   ├── cong_nghe.md     # Báo cáo Kiến trúc Công nghệ & Các Mẫu thiết kế Tối ưu
│   └── thumuc.md          # Tài liệu tổng quan Cấu trúc thư mục
│
├── FlashTicket.Domain/        # TẦNG DOMAIN: Lõi thực thể nghiệp vụ (Entities)
│   └── Entities/     # Chứa các class POCO (User, Event, Ticket, Order, TicketItem...)
│
├── FlashTicket.Application/  # TẦNG APPLICATION: Logic nghiệp vụ ứng dụng & Use Cases
│   ├── Common/Mappings/     # Các Profile ánh xạ dữ liệu AutoMapper
│   ├── DTOs/     # Đóng gói dữ liệu Request/Response (Events, Orders, Tickets...)
│   ├── Exceptions/    # Custom Exceptions (NotFoundException, ForbiddenException...)
│   ├── Repositories/   # Các Interface truy vấn & IUnitOfWork
│   └── Services/    # Xử lý Use Cases chính (OrderService, TicketService, EventService...)
│
├── FlashTicket.Infrastructure/  # TẦNG INFRASTRUCTURE: Kết nối Database SQL Server & Thư viện ngoài
│   ├── Migrations/    # Lịch sử thay đổi cơ sở dữ liệu EF Core
│   ├── Repositories/   # Triển khai truy vấn dữ liệu thực tế (UnitOfWork, OrderRepository...)
│   ├── Security/     # Triển khai băm mật khẩu BCrypt & tạo Token JWT
│   ├── FlashTicketDbContext.cs  # DbContext kết nối SQL Server
│   └── FlashTicketDbContextFactory.cs # Design-time Factory hỗ trợ EF Core CLI
│
└── FlashTicket.API/     # TẦNG API: Tiếp nhận HTTP Request & trả về Response (Presentation)
    ├── Controllers/     # RESTful API Endpoints (AuthController, OrdersController, TicketsController...)
    ├── Middlewares/     # Middleware Pipeline (ExceptionHandlingMiddleware)
    └── Program.cs     # File khởi chạy chính & Đăng ký DI Container
```

---

## 🔑 Giải thích chi tiết mục đích từng tầng (Layers)

### 1. FlashTicket.Domain (Core Layer)
* **Mục đích**: Chứa các quy tắc nghiệp vụ cốt lõi (Enterprise Business Rules).
* **Thành phần mới**:
  * `OrderStatus.cs`: Quản lý tập trung các trạng thái hợp lệ của đơn hàng.
  * `TicketItem.cs`: Quản lý vòng đời của từng chiếc vé cá thể, sinh mã QR ngẫu nhiên và đóng gói logic `.TransferTo(newUserId)` khống chế số lần chuyển nhượng chống phe vé.
  * `TicketTransferHistory.cs`: Lưu trữ thông tin vết chuyển nhượng vé (Audit Trail).

### 2. FlashTicket.Application (Core Layer)
* **Mục đích**: Chứa logic luồng công việc (Application Business Rules / Use Cases).
* **Thành phần mới**:
  * `Services/OrderService.cs`: Bổ sung `CancelOrderAsync` thẩm định quy tắc Cut-off 3 ngày, khóa bi quan bảng `Tickets` và khôi phục số lượng tồn kho `AvailableQuantity`.
  * `Services/TicketService.cs`: Xử lý luồng chuyển nhượng vé an toàn, vô hiệu QR cũ, sinh QR mới và lưu nhật ký.
  * `Exceptions/ForbiddenException.cs`: Ném ngoại lệ khi phát hiện hành vi trộm quyền hủy đơn hoặc trộm quyền chuyển nhượng vé của người khác.

### 3. FlashTicket.Infrastructure (Outer Layer)
* **Mục đích**: Triển khai chi tiết phần cứng, kết nối cơ sở dữ liệu và tích hợp các thư viện bên thứ ba.
* **Thành phần mới**:
  * `FlashTicketDbContextFactory.cs`: Giúp các lệnh `dotnet ef database update` / `migrations` tự động chạy từ terminal ở bất kỳ thư mục nào mà không bị lỗi Dependency Injection.
  * `TicketItemRepository.cs` & `TicketTransferHistoryRepository.cs`: Quản lý truy vấn cho các thực thể vé cá thể.

### 4. FlashTicket.API (Entry Point Layer)
* **Thành phần mới**:
  * `OrdersController.cs`: Endpoint `POST /api/orders/{id}/cancel` hủy đơn hàng và hoàn kho.
  * `TicketsController.cs`: Endpoint `POST /api/tickets/transfer` chuyển nhượng vé sang Email người đi hộ.
  * `ExceptionHandlingMiddleware.cs`: Bổ sung bóc tách `ForbiddenException` trả về HTTP Status `403 Forbidden` chuẩn hóa.
