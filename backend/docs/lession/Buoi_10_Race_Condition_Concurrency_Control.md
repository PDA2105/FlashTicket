# Buổi 10: Xử lý Race Condition & Concurrency Control (Chống bán quá số vé - Overbooking)

## Chủ đề: Giải quyết triệt để tranh chấp dữ liệu đồng thời bằng Optimistic Locking (RowVersion) & Pessimistic Locking (UPDLOCK, ROWLOCK) trong EF Core 8 & SQL Server

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn đến với **Buổi 10**! Ở Buổi 9, chúng ta đã hoàn thiện luồng đặt vé đơn lẻ (Order & Checkout Engine) kèm theo Explicit Transaction rất mượt mà. 

Tối nay, chúng ta sẽ đưa hệ thống **FlashTicket** vào thử thách cam go và thực tế nhất của một nền tảng bán vé: **Xử lý tranh chấp dữ liệu khi hàng ngàn người dùng cùng bấm nút đặt vé tại cùng một thời điểm**.

Sau 3 tiếng học tập và thực hành tối nay, bạn sẽ:
1. **Hiểu rõ bản chất Race Condition**: Nắm bắt nguyên nhân cốt lõi dẫn đến hiện tượng bán quá số vé thực tế (Overbooking).
2. **Làm chủ Optimistic Locking (Khóa lạc quan)**: Cấu hình `RowVersion` / Concurrency Token trong Entity Framework Core 8 để phát hiện và ngăn chặn ghi đè dữ liệu trùng lặp.
3. **Làm chủ Pessimistic Locking (Khóa bi quan)**: Viết các câu lệnh SQL Query Hint `WITH (UPDLOCK, ROWLOCK)` trong EF Core để khóa cứng bản ghi kho vé ở mức Database trong lúc xử lý thanh toán.
4. **Phòng tránh Deadlock**: Thiết kế tư duy sắp xếp thứ tự khóa tài nguyên (Resource Lock Ordering) khi một đơn hàng bao gồm nhiều loại vé.
5. **Giả lập Test đồng thời (Concurrency Test)**: Sử dụng Postman Runner / k6 / Node.js script để kiểm thử tải song song và nghiệm thu kết quả hệ thống.

---

## 🔑 Tư duy kiến trúc (Mental Model) & Bản chất của Race Condition

### 1. Kịch bản Race Condition gây ra Overbooking

Giả sử kho vé chỉ còn đúng **1 vé duy nhất** (`AvailableQuantity = 1`). Khi có 2 người dùng **User A** và **User B** cùng bấm nút "Đặt vé" tại cùng một millisecond:

```text
       USER A (Request 1)                         USER B (Request 2)
              │                                          │
              ▼                                          ▼
   [Đọc DB: AvailableQuantity = 1]            [Đọc DB: AvailableQuantity = 1]
              │                                          │
              ▼                                          ▼
   [Check: 1 >= 1 => TRUE]                    [Check: 1 >= 1 => TRUE]
              │                                          │
              ▼                                          ▼
   [Trừ kho: 1 - 1 = 0]                       [Trừ kho: 1 - 1 = 0]
              │                                          │
              ▼                                          ▼
   [Save DB: AvailableQuantity = 0]           [Save DB: AvailableQuantity = 0]
              │                                          │
              ▼                                          ▼
    TẠO ĐƠN HÀNG 1 THÀNH CÔNG                  TẠO ĐƠN HÀNG 2 THÀNH CÔNG
```

> [!CAUTION]
> **Hậu quả hệ lụy**: Cả 2 request đều thành công (HTTP status 201), 2 đơn hàng được ghi nhận trong hệ thống nhưng kho vé thực tế chỉ có 1. Đây gọi là hiện tượng **Overbooking (Bán lố vé)** - một thảm họa trong các hệ thống Flash Sale, Booking vé xem ca nhạc hoặc vé tàu xe!

---

## 🛡️ Hai chiến lược khóa (Locking Strategies)

Để giải quyết triệt để Race Condition, kiến trúc phần mềm cung cấp 2 trường phái giải quyết:

```text
                              CHỐNG OVERBOOKING
                                      │
            ┌─────────────────────────┴─────────────────────────┐
            ▼                                                   ▼
  OPTIMISTIC LOCKING                                 PESSIMISTIC LOCKING
  (Khóa lạc quan - RowVersion)                       (Khóa bi quan - UPDLOCK/ROWLOCK)
  - Giả định xung đột HIẾM KHI xảy ra                - Giả định xung đột LUÔN LUÔN xảy ra
  - Kiểm tra phiên bản khi SaveChanges               - Khóa bản ghi DB ngay khi SELECT
  - Phát hiện xung đột & Ném Exception               - Request đến sau BẮT BUỘC xếp hàng chờ
  - Phù hợp: Đơn hàng thông thường                   - Phù hợp: Flash Sale, Cháy vé sau vài giây
```

### Chiến lược 1: Optimistic Locking (Khóa lạc quan)
* **Nguyên lý**: Không khóa bản ghi trong lúc đọc. Mỗi dòng dữ liệu trong bảng `Tickets` sẽ có thêm một cột phiên bản `RowVersion` (`byte[]` kiểu SQL `rowversion` / `timestamp`).
* **Cơ chế**: Khi thực hiện `UPDATE`, EF Core chèn thêm điều kiện:
  ```sql
  UPDATE Tickets 
  SET AvailableQuantity = @NewQty, RowVersion = @NewVersion
  WHERE Id = @Id AND RowVersion = @OldVersion;
  ```
* **Kết quả**: Nếu bản ghi đã bị request khác thay đổi `RowVersion` trước đó, số dòng bị ảnh hưởng (Affected Rows) sẽ là `0`. EF Core lập tức ném ra ngoại lệ `DbUpdateConcurrencyException`. Ta bắt ngoại lệ này và chuyển thành lỗi nghiệp vụ thông báo cho người dùng.

### Chiến lược 2: Pessimistic Locking (Khóa bi quan)
* **Nguyên lý**: Giả định xung đột chắc chắn xảy ra trong các đợt mở bán vé VIP / Flash Sale. Khóa trực tiếp bản ghi vé ngay khi đọc lên từ Database.
* **Cơ chế**: Sử dụng gợi ý khóa (Query Hints) của SQL Server:
  ```sql
  SELECT * FROM Tickets WITH (UPDLOCK, ROWLOCK) WHERE Id = @TicketId;
  ```
  * `UPDLOCK` (Update Lock): Ngăn các transaction khác lấy lock để sửa hoặc xóa bản ghi này.
  * `ROWLOCK` (Row Lock): Chỉ khóa đúng dòng vé đang xét, không khóa toàn bộ bảng `Tickets`.
* **Kết quả**: Transaction đầu tiên giữ Lock. Bất kỳ Transaction nào khác cố đọc/ghi bản ghi này sẽ **phải xếp hàng chờ** cho đến khi Transaction đầu tiên `Commit` hoặc `Rollback`.

---

## 📊 So sánh Optimistic vs Pessimistic Locking

| Tiêu chí | Optimistic Locking (Khóa lạc quan) | Pessimistic Locking (Khóa bi quan) |
| :--- | :--- | :--- |
| **Cơ chế** | Kiểm tra `RowVersion` khi `SaveChangesAsync()` | Khóa dòng DB bằng `UPDLOCK, ROWLOCK` khi truy vấn |
| **Tải Database** | Nhẹ hơn, không giữ lock connection lâu | Nặng hơn nếu kết nối giữ lock quá dài |
| **Tốc độ xử lý** | Nhanh khi ít xung đột | Chậm hơn do các request phải xếp hàng (queue) |
| **Tỷ lệ retry/lỗi** | Request bị xung đột sẽ nhận lỗi ngay | Request chờ đến lượt và mua thành công nếu còn vé |
| **Nguy cơ Deadlock** | Rất thấp | Có nguy cơ nếu không sắp xếp thứ tự Lock |
| **Trường hợp sử dụng** | Đặt hàng thông thường, mua sắm hàng ngày | Vé ca nhạc HOT, Flash Sale cháy vé sau vài giây |

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ tác động lên cả 3 tầng của hệ thống FlashTicket: **Domain**, **Infrastructure**, và **Application**.

---

## ⏱️ Chặng 1: Cấu hình Optimistic Concurrency trên Entity Ticket (45 phút)

### Bước 1: Bổ sung thuộc tính `RowVersion` trong Domain Entity

Mở thực thể [Ticket.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Domain/Entities/Ticket.cs) ở tầng Domain và thêm thuộc tính theo dõi phiên bản:

```csharp
namespace FlashTicket.Domain.Entities;

public class Ticket
{
    public Guid Id { get; set; }
    public Guid EventId { get; set; }
    public string TicketType { get; set; } = string.Empty; // VIP, Standard, EarlyBird
    public decimal Price { get; set; }
    public int TotalQuantity { get; set; }
    public int AvailableQuantity { get; set; }
    
    /// <summary>
    /// Property theo dõi phiên bản dữ liệu dùng cho Optimistic Concurrency Control
    /// SQL Server sẽ tự động cập nhật byte array này mỗi khi dòng dữ liệu có thay đổi.
    /// </summary>
    public byte[] RowVersion { get; set; } = null!;

    // Navigation Properties
    public Event Event { get; set; } = null!;
    public ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();
}
```

---

### Bước 2: Cấu hình Fluent API Concurrency Token trong DbContext

Mở file [FlashTicketDbContext.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Infrastructure/Data/FlashTicketDbContext.cs) ở tầng Infrastructure và cấu hình thuộc tính `RowVersion` làm Concurrency Token:

```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    base.OnModelCreating(modelBuilder);

    // Cấu hình Concurrency Token cho thực thể Ticket
    modelBuilder.Entity<Ticket>(entity =>
    {
        entity.HasKey(t => t.Id);

        entity.Property(t => t.TicketType)
            .IsRequired()
            .HasMaxLength(50);

        entity.Property(t => t.Price)
            .HasColumnType("decimal(18,2)");

        // Đánh dấu RowVersion là kiểu Concurrency Token tự động cập nhật bởi SQL Server (rowversion / timestamp)
        entity.Property(t => t.RowVersion)
            .IsRowVersion();
    });
}
```

---

### Bước 3: Tạo và Chạy Migration cập nhật Database

Mở Terminal tại thư mục gốc của giải pháp hoặc sử dụng Package Manager Console để chạy lệnh Migration:

```bash
# Tạo Migration mới
dotnet ef migrations add AddRowVersionToTicket --project FlashTicket.Infrastructure --startup-project FlashTicket.API

# Cập nhật Database SQL Server
dotnet ef database update --project FlashTicket.Infrastructure --startup-project FlashTicket.API
``` 

> [!NOTE]
> Sau khi chạy Migration thành công, kiểm tra bảng `Tickets` trong SQL Server Management Studio (SSMS) hoặc Azure Data Studio, bạn sẽ thấy cột `RowVersion` có kiểu dữ liệu `timestamp` (hoặc `rowversion`).

---

## ⏱️ Chặng 2: Nâng cấp Repository hỗ trợ Pessimistic Lock & Xử lý Exception (75 phút)

### Bước 1: Khai báo & Triển khai `GetByIdWithLockAsync` trong Repository

Mở interface [ITicketRepository.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Repositories/ITicketRepository.cs) và bổ sung định nghĩa hàm lấy dữ liệu kèm Khóa bi quan:

```csharp
using FlashTicket.Domain.Entities;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Repositories;

public interface ITicketRepository
{
    Task<Ticket?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Truy vấn bản ghi Ticket và áp dụng Pessimistic Row Lock (UPDLOCK, ROWLOCK) 
    /// Ngăn chặn các request khác đọc/sửa bản ghi này cho đến khi Transaction hiện tại kết thúc.
    /// </summary>
    Task<Ticket?> GetByIdWithLockAsync(Guid id, CancellationToken cancellationToken = default);

    void Update(Ticket ticket);
}
```

Mở file [TicketRepository.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Infrastructure/Repositories/TicketRepository.cs) ở tầng Infrastructure để cài đặt hàm bằng SQL Server query hint:

```csharp
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using FlashTicket.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Infrastructure.Repositories;

public class TicketRepository : ITicketRepository
{
    private readonly FlashTicketDbContext _context;

    public TicketRepository(FlashTicketDbContext context)
    {
        _context = context;
    }

    public async Task<Ticket?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _context.Tickets.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
    }

    public async Task<Ticket?> GetByIdWithLockAsync(Guid id, CancellationToken cancellationToken = default)
    {
        // Sử dụng FromSqlInterpolated để thực thi câu lệnh SQL với Query Hint UPDLOCK, ROWLOCK
        // UPDLOCK: Giữ khóa cập nhật (Update Lock) ngăn transaction khác sửa
        // ROWLOCK: Khóa ở cấp độ dòng (Row Level), tránh khóa toàn bộ bảng
        return await _context.Tickets
            .FromSqlInterpolated($"SELECT * FROM Tickets WITH (UPDLOCK, ROWLOCK) WHERE Id = {id}")
            .FirstOrDefaultAsync(cancellationToken);
    }

    public void Update(Ticket ticket)
    {
        _context.Tickets.Update(ticket);
    }
}
```

---

### Bước 2: Bọc Xử lý Ngoại lệ Concurrency tại tầng Application (OrderService)

Mở file [OrderService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/OrderService.cs) ở tầng Application, cập nhật luồng Checkout để kết hợp cả **Pessimistic Lock** và **Optimistic Exception Handling**:

```csharp
using FlashTicket.Application.DTOs.Order;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _unitOfWork;

    public OrderService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<OrderResponseDto> CreateOrderAsync(Guid userId, CreateOrderRequestDto request, CancellationToken cancellationToken = default)
    {
        // 1. Sắp xếp danh sách vé theo Id tăng dần để NGHĨA VỤ PHÒNG CHỐNG DEADLOCK
        var sortedItems = request.Items.OrderBy(i => i.TicketId).ToList();

        // 2. Khởi tạo Explicit Transaction từ Unit of Work
        await using var transaction = await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            var order = new Order
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                OrderDate = DateTime.UtcNow,
                Status = OrderStatus.Pending,
                TotalPrice = 0
            };

            decimal grandTotal = 0;

            foreach (var item in sortedItems)
            {
                // 3. Sử dụng GetByIdWithLockAsync để lấy Pessimistic Lock (UPDLOCK, ROWLOCK)
                var ticket = await _unitOfWork.Tickets.GetByIdWithLockAsync(item.TicketId, cancellationToken);

                if (ticket == null)
                {
                    throw new NotFoundException($"Không tìm thấy loại vé có ID: {item.TicketId}");
                }

                // 4. Kiểm tra tồn kho ngay lập tức sau khi đã sở hữu Lock
                if (ticket.AvailableQuantity < item.Quantity)
                {
                    throw new BadRequestException($"Vé loại '{ticket.TicketType}' đã hết hoặc không đủ số lượng yêu cầu (Còn lại: {ticket.AvailableQuantity})!");
                }

                // 5. Trừ số lượng tồn kho
                ticket.AvailableQuantity -= item.Quantity;
                _unitOfWork.Tickets.Update(ticket);

                // 6. Tính toán đơn giá chính xác từ Server DB
                var itemTotal = ticket.Price * item.Quantity;
                grandTotal += itemTotal;

                order.OrderDetails.Add(new OrderDetail
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    TicketId = ticket.Id,
                    Quantity = item.Quantity,
                    UnitPrice = ticket.Price
                });
            }

            order.TotalPrice = grandTotal;
            await _unitOfWork.Orders.AddAsync(order, cancellationToken);

            // 7. Thực thi Lưu DB & Commit Transaction
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _unitOfWork.CommitTransactionAsync(cancellationToken);

            return MapToOrderResponseDto(order);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            // Bắt ngoại lệ Optimistic Concurrency nếu có request khác can thiệp trước khi commit
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw new BadRequestException("Vé đang có người khác thao tác thanh toán hoặc đã hết số lượng. Vui lòng thử lại!");
        }
        catch (Exception)
        {
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw;
        }
    }
}
```

---

## ⏱️ Chặng 3: Giả lập kịch bản Concurrency & Nghiệm thu (60 phút)

### Bước 1: Chuẩn bị Dữ liệu Test trong SQL Server

Thực thi câu lệnh SQL sau trong database `FlashTicketDb` để đặt lại số lượng tồn kho của 1 vé về đúng **1 vé**:

```sql
-- Tìm Ticket ID cần test
SELECT Id, TicketType, AvailableQuantity FROM Tickets;

-- Set kho vé về đúng 1 vé duy nhất để test Race Condition
UPDATE Tickets 
SET AvailableQuantity = 1 
WHERE Id = 'YOUR-TICKET-GUID-HERE';
```

---

### Bước 2: Viết Test Script Giả lập Tải Đồng Thời (Concurrent Test Script)

Bạn có thể chọn 1 trong 2 cách sau để bắn liên tục 15-20 requests cùng 1 thời điểm.

#### Cách A: Sử dụng Script Node.js (`concurrency_test.js`)

Tạo file `concurrency_test.js` trong thư mục `scratch/` hoặc thư mục test:

```javascript
const axios = require('axios');

const API_URL = 'http://localhost:5000/api/orders';
const JWT_TOKEN = 'YOUR_BEARER_TOKEN_HERE';
const TICKET_ID = 'YOUR-TICKET-GUID-HERE';

// Số lượng request bắn đồng thời
const CONCURRENT_REQUESTS = 15;

async function sendOrderRequest(index) {
  try {
    const response = await axios.post(
      API_URL,
      {
        items: [
          {
            ticketId: TICKET_ID,
            quantity: 1
          }
        ]
      },
      {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log(`[Request #${index}] SUCCESS (Status ${response.status}): OrderId = ${response.data.id}`);
  } catch (error) {
    if (error.response) {
      console.log(`[Request #${index}] FAILED (Status ${error.response.status}): ${error.response.data.message || error.response.data.title}`);
    } else {
      console.log(`[Request #${index}] ERROR: ${error.message}`);
    }
  }
}

async function runRaceConditionTest() {
  console.log(`🚀 Bắt đầu bắn ${CONCURRENT_REQUESTS} requests đồng thời đặt mua vé ${TICKET_ID}...`);
  
  const tasks = [];
  for (let i = 1; i <= CONCURRENT_REQUESTS; i++) {
    tasks.push(sendOrderRequest(i));
  }

  await Promise.all(tasks);
  console.log('🏁 Hoàn tất kiểm thử đồng thời!');
}

runRaceConditionTest();
```

#### Cách B: Sử dụng Postman Collection Runner
1. Tạo một Request `POST /api/orders` trong Postman.
2. Thêm Authorization Token (Bearer Token).
3. Mở **Collection Runner** -> Chọn số lượng Virtual Users / Iterations = 10 - 20 -> Đánh dấu chọn **Run concurrently**.

---

### Bước 3: Đánh giá Kết quả Nghiệm thu

#### 1. Kiểm tra Response Logs
Kỳ vọng kết quả trên Terminal khi chạy Script:
```text
🚀 Bắt đầu bắn 15 requests đồng thời đặt mua vé GUID-123...
[Request #1] SUCCESS (Status 201): OrderId = a1b2c3d4-...
[Request #2] FAILED (Status 400): Vé loại 'VIP' đã hết hoặc không đủ số lượng yêu cầu (Còn lại: 0)!
[Request #3] FAILED (Status 400): Vé loại 'VIP' đã hết hoặc không đủ số lượng yêu cầu (Còn lại: 0)!
...
[Request #15] FAILED (Status 400): Vé loại 'VIP' đã hết hoặc không đủ số lượng yêu cầu (Còn lại: 0)!
🏁 Hoàn tất kiểm thử đồng thời!
```

#### 2. Kiểm tra Database SQL Server
Chạy câu lệnh truy vấn trong SQL Server:

```sql
-- 1. Kiểm tra tồn kho khả dụng
SELECT Id, TicketType, TotalQuantity, AvailableQuantity 
FROM Tickets 
WHERE Id = 'YOUR-TICKET-GUID-HERE';

-- 2. Kiểm tra số lượng đơn hàng sinh ra cho vé này
SELECT COUNT(*) AS TotalOrdersCreated 
FROM OrderDetails 
WHERE TicketId = 'YOUR-TICKET-GUID-HERE';
```

> [!IMPORTANT]
> **Tiêu chí ĐẠT (PASS)**:
> * `AvailableQuantity` dừng lại chính xác ở mức **`0`** (Tuyệt đối không bị tụt xuống âm `-1`, `-2`).
> * Chỉ có **duy nhất 1 bản ghi OrderDetail** được tạo ra ứng với đơn hàng mua thành công.

---

## 🚨 Lời khuyên của Mentor (Để tránh Deadlock trong Concurrency)

### 1. Quy tắc Sắp xếp Thứ tự Khóa tài nguyên (Resource Lock Ordering)

> [!WARNING]
> **Hiểm họa Deadlock khi mua nhiều loại vé khác nhau**:
> Giả sử 1 đơn hàng có thể mua đồng thời 2 loại vé A và B.
> * **Client 1** gửi request mua [Vé A, Vé B] $\rightarrow$ System thực hiện Lock Vé A trước, sau đó chờ Lock Vé B.
> * **Client 2** gửi request mua [Vé B, Vé A] $\rightarrow$ System thực hiện Lock Vé B trước, sau đó chờ Lock Vé A.
> 
> Khi đó: Client 1 giữ A chờ B, Client 2 giữ B chờ A $\rightarrow$ Database rơi vào **Deadlock** (Khóa tĩnh)! SQL Server sẽ buộc phải hy sinh (kill) 1 trong 2 transaction làm Deadlock Victim.

**Giải pháp triệt để**: Luôn luôn sắp xếp danh sách `TicketId` theo một thứ tự cố định (ví dụ: thứ tự tăng dần `OrderBy(x => x.TicketId)`) **trước khi xin cấp Lock**:

```csharp
// Luôn sắp xếp TicketId tăng dần trước khi loop lấy Lock
var sortedItems = request.Items.OrderBy(i => i.TicketId).ToList();
```

---

### 2. Tư duy đặt câu hỏi prompt với Cursor AI / Copilot

Khi bạn cần hỗ trợ về Concurrency hoặc SQL Lock Hints trong EF Core, hãy sử dụng cấu trúc prompt mẫu sau:

> *"Hãy hướng dẫn tôi cách viết truy vấn thực thể Ticket trong EF Core 8 với cú pháp SQL Server `WITH (UPDLOCK, ROWLOCK)` bằng `FromSqlInterpolated` để khóa dòng dữ liệu khi trừ tồn kho vé, đồng thời giải thích cách bắt ngoại lệ `DbUpdateConcurrencyException` khi kết hợp với Optimistic Concurrency Token (`RowVersion`)."*

---

## ✅ Checklist hoàn thành Buổi 10

- [x] Thêm thuộc tính `byte[] RowVersion` vào thực thể `Ticket.cs` ở tầng Domain.
- [x] Cấu hình Fluent API `IsRowVersion()` cho thuộc tính `RowVersion` trong `FlashTicketDbContext.cs`.
- [x] Tạo và chạy Migration `AddRowVersionToTicket` để thêm cột `rowversion` / `timestamp` vào SQL Server.
- [x] Thêm hàm `GetByIdWithLockAsync` vào `ITicketRepository` và triển khai câu lệnh SQL Hint `WITH (UPDLOCK, ROWLOCK)` trong `TicketRepository`.
- [x] Cập nhật `OrderService`: Sắp xếp `TicketId` tăng dần trước khi duyệt lấy Lock để phòng tránh Deadlock.
- [x] Bọc khối lệnh `SaveChangesAsync()` bằng khối `try-catch (DbUpdateConcurrencyException)` và ném lỗi nghiệp vụ thân thiện `BadRequestException`.
- [x] Chuẩn bị dữ liệu SQL test (`AvailableQuantity = 1`).
- [x] Thực hiện bắn 10 - 20 requests đồng thời bằng Postman Runner hoặc Node.js test script.
- [x] Đạt kết quả nghiệm thu: Đúng 1 request trả về `201 Created`, các request còn lại trả về `400 Bad Request`, `AvailableQuantity` dừng lại chính xác ở mức `0`.

---

**Kết thúc Buổi 10 – Xử lý Race Condition & Concurrency Control (Chống bán quá số vé - Overbooking)**
