# Buổi 12: Xây dựng Logic Nghiệp vụ Hủy vé, Hoàn tiền & Mở rộng Cơ chế Xóa mềm (Soft Delete Lifecycle)

## Chủ đề: Xây dựng Logic Nghiệp vụ Hủy vé, Hoàn tiền, Quy tắc Cut-off 3 Ngày, Feature Chuyển nhượng Vé (Ticket Transfer Engine) & Mở rộng Cơ chế Xóa mềm (Soft Delete Lifecycle)

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn bước vào **Buổi 12**! Ở các buổi trước, chúng ta đã xử lý rất tốt chiều **"bán ra"** (Checkout Engine, Explicit Transactions, Pessimistic Locking & AutoMapper). Hôm nay, hệ thống **FlashTicket** sẽ hoàn thiện chiều ngược lại và mở rộng các tính năng nâng cao: **Hủy đơn hàng, hoàn trả tồn kho vé, quy tắc cut-off 3 ngày, tính năng chuyển nhượng vé an toàn (Ticket Transfer) và bảo vệ toàn vẹn dữ liệu khi xóa bỏ tài nguyên**.

Sau 3 tiếng học tập và thực hành tối nay, bạn sẽ:
1. **Thấu hiểu tính đối碎 trong Inventory**: Hiểu rõ tại sao khi Hủy đơn hàng, việc hoàn trả số lượng vé đã đặt (`AvailableQuantity += Quantity`) lại đòi hỏi mức độ cẩn trọng và khóa dữ liệu (Pessimistic Locking `UPDLOCK, ROWLOCK`) tương đương với chiều mua vé.
2. **Thiết kế Domain State Machine cho Order**: Đóng gói quy tắc chuyển đổi trạng thái đơn hàng (State Transition) vào trong chính thực thể Domain (`Order.cs`), tuân thủ tư duy Rich Domain Model.
3. **Thực thi Hoàn vé an toàn với Explicit Transaction**: Điều phối Transaction bằng `UnitOfWork` để đảm bảo tính nguyên tố (Atomicity) — chỉ khi hoàn kho thành công và đổi trạng thái đơn thành công thì Transaction mới được `Commit`.
4. **Kiểm soát Quyền & Bảo vệ Idempotency**: Ngăn chặn tuyệt đối hành vi bấm nút Hủy trùng lặp (Duplicate Cancellation) gây khống kho vé, cũng như chặn hành vi trộm quyền hủy đơn của người dùng khác.
5. **Áp dụng Quy tắc Hủy vé Cut-off 3 Ngày (72 giờ)**: Chỉ cho phép người dùng hủy vé và hoàn tiền nếu thời điểm hủy diễn ra trước thời điểm sự kiện bắt đầu ít nhất 3 ngày (`Event.StartTime.AddDays(-3) > DateTime.UtcNow`).
6. **Phát triển Tính năng Chuyển Nhượng Vé An Toàn (Ticket Transfer Engine)**: Cho phép chuyển chủ sở hữu hợp pháp sang Email/SĐT người nhận, **vô hiệu hóa mã QR cũ** và **sinh mã QR mới** gửi thẳng vào tài khoản người đi hộ. Đặt giới hạn khống chế tối đa **1 hoặc 2 lần chuyển nhượng** (`TransferCount <= MaxAllowedTransfers`) để triệt hạ phe vé.
7. **Mở rộng Cascade Soft Delete Lifecycle**: Áp dụng cơ chế Xóa mềm (Soft Delete) với EF Core Global Query Filters (`HasQueryFilter`), đảm bảo khi xóa bỏ sự kiện hoặc loại vé thì toàn bộ lịch sử đơn hàng và báo cáo tài chính vẫn được giữ nguyên vẹn.

---

## 🔑 Tư duy kiến trúc (Mental Model): Vì sao luồng Hủy vé & Xóa mềm lại phức tạp?

### 1. Tính đối xứng trong Quản lý Tồn kho (Inventory Symmetry)

Trong một hệ thống E-commerce / Event Ticketing, chiều **Bán vé (Checkout)** và chiều **Hủy vé (Cancellation/Refund)** là hai mặt của một đồng xu:

```text
                     LUỒNG BIẾN ĐỔI TỒN KHO (INVENTORY LIFECYCLE)

   [TỒN KHO BAN ĐẦU] ─── (Checkout - Trừ vé) ───► [TỒN KHO ĐÃ GIẢM]
         ▲                                                │
         │                                                │
         └────────── (Cancel Order - Hoàn vé) ────────────┘
```

* **Chiều Bán out (Checkout)**: `AvailableQuantity = AvailableQuantity - Quantity` (Yêu cầu `AvailableQuantity >= Quantity`).
* **Chiều Hoàn in (Cancel)**: `AvailableQuantity = AvailableQuantity + Quantity`.

> [!CAUTION]
> **Rủi ro Tranh chấp Dữ liệu ở Chiều Hủy vé**:
> Nếu người dùng A đang gửi API **Hủy đơn hàng** (trả lại 2 vé vào kho) đúng vào millisecond mà người dùng B đang gửi API **Đặt mua vé** (trừ vé khỏi kho), câu lệnh `SELECT` và `UPDATE` trên cùng một bản ghi `Ticket` sẽ xảy ra Race Condition nếu không được bảo vệ bằng **Pessimistic Locking (`UPDLOCK, ROWLOCK`)** và nằm trong một **Explicit Transaction**.

---

### 2. Quy tắc Nghiệp vụ Hoàn vé (Business Invariants) & Cut-off 3 Ngày

Không phải đơn hàng nào cũng có thể hủy. Trước khi thực hiện hoàn kho và đổi trạng thái, hệ thống phải thẩm định 4 điều kiện sinh tử:

```text
                                BỘ LỌC QUY TẮC HỦY ĐƠN
                                          │
                                          ▼
                      ┌───────────────────────────────────────┐
                      │ 1. Trạng thái hiện tại                │
                      │    (Status != Cancelled / Expired)    │
                      └───────────────────┬───────────────────┘
                                          │ PASSED
                                          ▼
                      ┌───────────────────────────────────────┐
                      │ 2. Quyền sở hữu (Ownership)           │
                      │    (order.UserId == userId || Admin)  │
                      └───────────────────┬───────────────────┘
                                          │ PASSED
                                          ▼
                      ┌───────────────────────────────────────┐
                      │ 3. Quy tắc Cut-off 3 Ngày (72h)       │
                      │ (Event.StartTime.AddDays(-3) > UtcNow) │
                      └───────────────────┬───────────────────┘
                                          │ PASSED
                                          ▼
                      ┌───────────────────────────────────────┐
                      │ 4. Bảo vệ Idempotency                 │
                      │    (Chống bấm hủy 2 lần liên tiếp)   │
                      └───────────────────────────────────────┘
```

* **Không thể hủy đơn hàng đã bị hủy (Status == Cancelled) hoặc đơn đã hết hạn (Expired)**.
* **Chỉ cho phép hủy đơn nếu sự kiện chưa diễn ra trước 3 ngày (72 giờ)**: `Event.StartTime.AddDays(-3) > DateTime.UtcNow`.
* **Phân quyền**: Customer chỉ được hủy đơn của chính mình; Admin có quyền hủy cưỡng chế bất kỳ đơn nào kèm lý do.

---

### 3. Cascade Soft Delete Lifecycle: Bảo vệ Lịch sử Tài chính

Trong Clean Architecture và thiết kế Database doanh nghiệp, **tuyệt đối không bao giờ dùng `DELETE FROM` (Hard Delete)** đối với các thực thể cốt lõi như `Events`, `Tickets`, `Orders`.

```text
                                SOFT DELETE LIFECYCLE
                                
  Hard Delete (SAI ❌):
  [Delete Event] ──► (Bảng Event mất dòng) ──► FK constraint lỗi / Mất lịch sử Doanh thu!

  Cascade Soft Delete (DÙNG ✅):
  [Delete Event] ──► Event.IsDeleted = true 
                  ──► Ticket.IsDeleted = true (Global Query Filter ẩn khỏi trang Search)
                  ──► Order & OrderDetail GIỮ NGUYÊN (Để Admin xem báo cáo tài chính)
```

* **Cascade Soft Delete**: Khi một Sự kiện bị Soft Delete, các vé và đơn hàng liên quan phải giữ nguyên vẹn tính tham chiếu lịch sử, tuyệt đối không được xóa vật lý gây mất mát số liệu tài chính.
* **Global Query Filter**: EF Core tự động thêm `WHERE IsDeleted = 0` vào mọi truy vấn public.
* **Báo cáo Lịch sử**: Khi Admin cần tra cứu doanh thu lịch sử của đơn hàng thuộc về một Event đã Soft Delete, ta sử dụng `.IgnoreQueryFilters()` để truy cập lại dữ liệu.

---

### 4. Engine Chuyển Nhượng Vé An Toàn (Ticket Transfer Engine)

```text
                             LUỒNG CHUYỂN NHƯỢNG VÉ AN TOÀN

   [NGƯỜI CHUYỂN (User A)]                             [NGƯỜI NHẬN (User B)]
              │                                                  │
              ▼                                                  │
   [Chọn Vé & Nhập Email B]                                      │
              │                                                  │
              ▼                                                  │
   [Check: TransferCount < 2]                                    │
              │                                                  │
              ▼                                                  │
  ┌──────────────────────────────────────────────────────────┐   │
  │ EXPLICIT TRANSACTION (Unit of Work)                      │   │
  │ 1. Revoke Mã QR cũ (qrCode_old => INVALIDATED)           │   │
  │ 2. Sinh Mã QR mới (qrCode_new = Guid.NewGuid())          │   │
  │ 3. Đổi Chủ sở hữu (Ticket.UserId = UserB.Id)             │   │
  │ 4. Tăng đếm: Ticket.TransferCount += 1                   │   │
  │ 5. Ghi Log Audit: TicketTransferHistory                  │   │
  └──────────────────────────────────────────────────────────┘   │
              │                                                  │
              └──────────────────────────────────────────────────►
                                                         [Nhận QR mới vào App]
                                                         (Trở thành chủ hợp pháp)
```

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ làm việc trên cả 3 tầng của hệ thống FlashTicket: **Domain**, **Application**, và **API**.

```text
 FlashTicket.Domain          ──► Bổ sung Order.Cancel(), TicketItem.TransferTo(), Exceptions
 FlashTicket.Application     ──► CancelOrderAsync(), TransferTicketAsync()
 FlashTicket.API             ──► OrdersController (/cancel) & TicketsController (/transfer)
```

---

## ⏱️ Chặng 1: Bổ sung Phương thức Hủy đơn & State Transition trong Domain/Application (60 phút)

### Bước 1: Cập nhật Thực thể Domain `Order.cs`

Mở file [Order.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Domain/Entities/Order.cs) ở tầng `FlashTicket.Domain` và thêm phương thức nghiệp vụ:

```csharp
namespace FlashTicket.Domain.Entities;

public class Order
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid EventId { get; set; }
    public decimal TotalPrice { get; set; }
    public OrderStatus Status { get; private set; } = OrderStatus.Pending;
    public string? CancelReason { get; private set; }
    public DateTime? CancelledAt { get; private set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public virtual User User { get; set; } = null!;
    public virtual Event Event { get; set; } = null!;
    public virtual ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();

    /// <summary>
    /// Domain Method: Chuyển trạng thái đơn hàng sang Cancelled
    /// </summary>
    public void Cancel(string reason)
    {
        if (Status == OrderStatus.Cancelled)
        {
            throw new BadRequestException("Đơn hàng này đã được hủy trước đó.");
        }

        if (Status == OrderStatus.Expired)
        {
            throw new BadRequestException("Không thể hủy đơn hàng đã quá hạn thanh toán.");
        }

        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new BadRequestException("Vui lòng cung cấp lý do hủy đơn hàng.");
        }

        Status = OrderStatus.Cancelled;
        CancelReason = reason;
        CancelledAt = DateTime.UtcNow;
    }
}
```

> [!TIP]
> **Tư duy Encapsulation (Đóng gói)**: Thuộc tính `Status`, `CancelReason` và `CancelledAt` được để `private set`. Ngoại tầng chỉ có thể thay đổi trạng thái đơn thông qua việc gọi phương thức nghiệp vụ `.Cancel(reason)`. Điều này ngăn chặn việc dev trẻ tự ý gán `order.Status = OrderStatus.Cancelled` mà quên kiểm tra invariant hoặc quên ghi nhận thời gian hủy.

---

### Bước 2: Cập nhật Interface `IOrderService.cs`

Mở file [IOrderService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/Interfaces/IOrderService.cs):

```csharp
namespace FlashTicket.Application.Services.Interfaces;

public interface IOrderService
{
    Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// Hủy đơn hàng và hoàn trả tồn kho vé với Pessimistic Locking
    /// </summary>
    Task<OrderResponse> CancelOrderAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancellationToken cancellationToken = default);
}
```

---

### Bước 3: Cập nhật `OrderResponse` và `OrderMappingProfile`

Cập nhật DTO [OrderResponse.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/Orders/OrderResponse.cs) và [OrderMappingProfile.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Mappings/OrderMappingProfile.cs) để phản ánh trạng thái hủy mới nhất:

```csharp
public class OrderResponse
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<OrderDetailResponse> OrderDetails { get; set; } = new();
}
```

---

## ⏱️ Chặng 2: Triển khai Logic Hoàn vé với Transaction & Locking (60 phút)

Triển khai phương thức `CancelOrderAsync` trong `OrderService.cs`:
1. Lấy thông tin `Order` kèm `OrderDetails` theo `orderId`.
2. Kiểm tra quyền sở hữu (`order.UserId == userId` hoặc `isAdmin == true`).
3. Kiểm tra thời gian sự kiện (`Event.StartTime.AddDays(-3) > DateTime.UtcNow` - Hủy trước ít nhất 3 ngày).
4. Mở **Explicit Transaction**.
5. Duyệt qua từng `OrderDetail`, gọi `_unitOfWork.Tickets.GetByIdWithLockAsync(item.TicketId)` để khóa dòng vé (`UPDLOCK, ROWLOCK`).
6. Cộng lại tồn kho: `ticket.AvailableQuantity += item.Quantity`.
7. Chuyển trạng thái đơn: `order.Cancel(...)`.
8. Lưu thay đổi `_unitOfWork.SaveChangesAsync()`.
9. `_unitOfWork.CommitTransactionAsync()`.

```csharp
namespace FlashTicket.Application.Services.Implementations;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly ILogger<OrderService> _logger;

    public OrderService(IUnitOfWork unitOfWork, IMapper mapper, ILogger<OrderService> logger)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _logger = logger;
    }

    public async Task<OrderResponse> CancelOrderAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancellationToken cancellationToken = default)
    {
        // 1. Lấy thông tin Order kèm OrderDetails theo orderId
        var order = await _unitOfWork.Orders.GetByIdWithDetailsAsync(orderId, cancellationToken);
        if (order == null)
        {
            throw new NotFoundException($"Không tìm thấy đơn hàng với ID: {orderId}");
        }

        // 2. Kiểm tra quyền sở hữu (order.UserId == userId hoặc isAdmin == true)
        if (!isAdmin && order.UserId != userId)
        {
            throw new ForbiddenException("Bạn không có quyền hủy đơn hàng của người dùng khác.");
        }

        // 3. Kiểm tra thời gian sự kiện: Chỉ cho phép hủy trước ít nhất 3 ngày (72h)
        var eventItem = await _unitOfWork.Events.GetByIdAsync(order.EventId, cancellationToken);
        if (eventItem != null)
        {
            var deadlineToCancel = eventItem.StartTime.AddDays(-3);
            if (DateTime.UtcNow >= deadlineToCancel)
            {
                throw new BadRequestException(
                    $"Chỉ cho phép hủy đơn hàng trước thời điểm diễn ra sự kiện ít nhất 3 ngày (trước {deadlineToCancel:dd/MM/yyyy HH:mm} UTC).");
            }
        }

        // 4. Mở Explicit Transaction
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            // 5. Duyệt qua từng OrderDetail, khóa dòng vé với Pessimistic Locking
            var sortedDetails = order.OrderDetails.OrderBy(d => d.TicketId).ToList();

            foreach (var item in sortedDetails)
            {
                // Khóa dòng vé (UPDLOCK, ROWLOCK)
                var ticket = await _unitOfWork.Tickets.GetByIdWithLockAsync(item.TicketId, cancellationToken);
                if (ticket == null)
                {
                    throw new NotFoundException($"Không tìm thấy loại vé ID: {item.TicketId}");
                }

                // Cộng lại tồn kho: ticket.AvailableQuantity += item.Quantity
                ticket.AvailableQuantity += item.Quantity;
            }

            // 6. Chuyển trạng thái đơn: order.Cancel(...)
            order.Cancel("Người dùng yêu cầu hủy đơn hàng.");

            // 7. Lưu thay đổi & Commit Transaction
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _unitOfWork.CommitTransactionAsync(cancellationToken);

            return _mapper.Map<OrderResponse>(order);
        }
        catch (Exception ex)
        {
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            _logger.LogError(ex, "Lỗi khi hủy đơn hàng ID: {OrderId}. Đã Rollback Transaction.", orderId);
            throw;
        }
    }
}
```

---

## ⏱️ Chặng 3: Xây dựng Endpoint API & Kiểm thử Postman (60 phút)

### Bước 1: Thêm Endpoint `POST /api/orders/{id}/cancel` trong `OrdersController.cs`

Mở file [OrdersController.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Controllers/OrdersController.cs) và thêm endpoint:

```csharp
namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    /// <summary>
    /// Endpoint Hủy đơn hàng và Hoàn trả tồn kho vé
    /// </summary>
    [HttpPost("{id:guid}/cancel")]
    public async Task<IActionResult> CancelOrder(Guid id, CancellationToken cancellationToken)
    {
        // Trích xuất UserId và Role từ Claims context để truyền vào Service
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var isAdmin = User.IsInRole("Admin");

        var response = await _orderService.CancelOrderAsync(id, userId, isAdmin, cancellationToken);
        return Ok(response);
    }
}
```

---

### Bước 2: Kịch bản Kiểm thử trên Postman (Postman Test Suite)

#### 🧪 Test Case 1 (Hủy hợp lệ): 
Đặt mua 2 vé VIP (Kho vé giảm từ `500` $\rightarrow$ `498`). Gọi API Hủy đơn `POST /api/orders/{id}/cancel` $\rightarrow$ Trạng thái đơn đổi thành `Cancelled`, kho vé hồi phục chính xác về `500`.

#### 🧪 Test Case 2 (Hủy trùng lặp): 
Gọi API Hủy lần 2 cho cùng đơn hàng đó $\rightarrow$ Bị chặn với lỗi `400 Bad Request` (*"Đơn hàng này đã được hủy trước đó."*). Kho vé không bị tăng bậy lần 2!

#### 🧪 Test Case 3 (Trộm quyền hủy): 
Dùng tài khoản User B gửi request hủy đơn của User A $\rightarrow$ Bị chặn với lỗi `403 Forbidden` hoặc `404 Not Found` (*"Bạn không có quyền hủy đơn hàng của người dùng khác."*).

---

## ⏱️ Chặng Mở Rộng: Feature Chuyển Nhượng Vé (Ticket Transfer Engine) & Anti-Scalping

### Bước 1: Entity `TicketItem.cs` & `TicketTransferHistory.cs`

```csharp
public class TicketItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; private set; } // Owner hiện tại
    public string QrCodeToken { get; private set; } = Guid.NewGuid().ToString();
    public int TransferCount { get; private set; } = 0;
    public int MaxAllowedTransfers { get; set; } = 2; // Giới hạn tối đa 2 lần (Anti-scalping)
    public bool IsUsed { get; set; } = false;

    public void TransferTo(Guid newUserId)
    {
        if (IsUsed) throw new BadRequestException("Vé đã được soát vé, không thể chuyển nhượng.");
        if (TransferCount >= MaxAllowedTransfers)
            throw new BadRequestException($"Vé đã đạt giới hạn chuyển nhượng tối đa ({MaxAllowedTransfers} lần).");

        UserId = newUserId;
        QrCodeToken = Guid.NewGuid().ToString(); // Hủy QR cũ, sinh QR mới
        TransferCount += 1;
    }
}
```

---

### Bước 2: API Endpoint `POST /api/tickets/transfer`

```csharp
[HttpPost("transfer")]
[Authorize]
public async Task<IActionResult> TransferTicket([FromBody] TransferTicketRequest request, CancellationToken cancellationToken)
{
    var currentUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var result = await _ticketService.TransferTicketAsync(currentUserId, request, cancellationToken);
    return Ok(result);
}
```

---

## 💡 Lời khuyên của mentor

* **Bảo vệ Idempotency**: Việc hủy đơn phải đảm bảo tính Idempotent — không thể để người dùng bấm hủy liên tiếp 2 lần làm tăng tồn kho gấp đôi!
* **Resource Lock Ordering**: Khi khóa bi quan nhiều dòng bản ghi, luôn `.OrderBy(d => d.TicketId)` để tránh Deadlock trên SQL Server.
* **Chống Phe Vé**: Giới hạn `MaxAllowedTransfers = 2` ngăn phe vé dùng tool chuyển nhượng lòng vòng qua nhiều tài khoản để tăng giá vé ăn chênh lệch.

---

## 🤖 Prompt tham khảo cho Cursor AI

```text
"Hãy viết hàm CancelOrderAsync trong OrderService (.NET 8) sử dụng UnitOfWork transaction, khóa bi quan bảng Tickets để hoàn lại AvailableQuantity và bắt các ngoại lệ nghiệp vụ hợp lệ".
```

---

> [!SUCCESS]
> **Chúc mừng bạn đã cập nhật hoàn chỉnh Giáo trình Buổi 12!**
> Giáo trình đã được chuẩn hóa và bảo lưu trọn vẹn toàn bộ 3 Chặng gốc kèm theo các tính năng mở rộng cao cấp nhất!
