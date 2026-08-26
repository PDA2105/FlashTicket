# Buổi 13: Thiết kế Giải pháp Phân trang (Pagination) & Sắp xếp (Sorting) Chuẩn RESTful Cấp Hệ thống

## Chủ đề: Thiết kế & Xây dựng Bộ Khung Phân trang (Pagination) & Sắp xếp Động (Dynamic Sorting) Tái Sử dụng Chuẩn Enterprise, Bảo vệ SQL Injection với Column Mapping Whitelist & Tối ưu RAM với IQueryable Extension

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn đến với **Buổi 13**! Đến thời điểm hiện tại, hầu hết các luồng nghiệp vụ ghi/chỉnh sửa cốt lõi (Events, Tickets, Orders, Cancellation, Soft Delete) đều đã hoàn tất. Hôm nay, chúng ta sẽ nâng cấp toàn bộ tầng truy vấn đọc dữ liệu (**Query / Read Side**) lên tiêu chuẩn công nghiệp: **Xây dựng một bộ khung Phân trang & Sắp xếp động tái sử dụng cho toàn bộ dự án**.

Sau 3 tiếng học tập và thực hành tối nay, bạn sẽ:
1. **Chuẩn hóa RESTful Pagination Metadata**: Thống nhất cấu trúc JSON trả về cho toàn bộ API danh sách (`/api/events`, `/api/orders`, `/api/tickets`) với đầy đủ các chỉ số `pageIndex`, `pageSize`, `totalCount`, `totalPages`, `hasPreviousPage`, `hasNextPage`.
2. **Khống chế Ngưỡng Phân trang & Bảo vệ Hạ tầng (Boundary Safeguards)**: Thiết kế `PaginationParams` tự động giới hạn `MaxPageSize = 50` bằng `Math.Clamp`, ngăn chặn tuyệt đối các request ác ý cố tình truyền `pageSize=1000000` làm sập RAM server.
3. **Bảo vệ SQL Injection & Invalid Field Safety với Whitelist Mapping**: Xây dựng cơ chế kiểm tra `Dictionary<string, Expression<Func<T, object>>>` whitelist các cột sắp xếp hợp lệ, tự động loại bỏ các tham số không nằm trong danh sách và fallback an toàn thay vì crash câu truy vấn hoặc lộ schema DB.
4. **Tối ưu RAM qua IQueryable Extension**: Đảm bảo toàn bộ thao tác phân trang và sắp xếp diễn ra 100% tại SQL Server thông qua mệnh đề `ORDER BY ... OFFSET ... FETCH NEXT` trước khi nạp dữ liệu lên bộ nhớ bằng `.ToListAsync()`.
5. **Multi-criteria Dynamic Sorting Engine**: Hỗ trợ Client gửi tham số chuỗi sắp xếp đa tiêu chuẩn qua Query String (ví dụ: `?sortBy=price_desc,createdAt_asc`) và tự động chuyển đổi thành LINQ `OrderBy` / `ThenBy` / `OrderByDescending` / `ThenByDescending`.
6. **Thực thi Deterministic Ordering (Sắp xếp Nhất quán)**: Giải quyết triệt để lỗi "nhảy bản ghi lộn xộn giữa các trang" trong SQL Server bằng cách luôn đảm bảo fallback về khóa chính `Id` hoặc `CreatedAt`.
7. **Áp dụng Đồng bộ cho EventService & OrderService**: Tái cấu trúc endpoint danh sách sự kiện và lịch sử đơn hàng của người dùng (`/api/orders/my-orders`).

---

## 🔑 Tư duy kiến trúc (Mental Model): Vì sao không nên viết logic Phân trang & Sort thủ công rải rác?

### 1. Thách thức khi viết Logic Phân trang / Sort thủ công tại từng Service

Nếu mỗi Service (`EventService`, `OrderService`, `TicketService`) tự viết logic `Skip()`, `Take()`, `OrderBy()` riêng lẻ:

```text
 ❌ CÁCH VIẾT THỦ CÔNG RẢI RÁC (ANTIPATTERN)

 Request ?sortBy=price&page=1 ──► [EventService] ──► Parse string thủ công ──► Skip/Take
 Request ?sort_by=created_at  ──► [OrderService] ──► Parse if/else thủ công ──► Skip/Take
 Request ?sort=title         ──► [UserService]  ──► Viết trùng lặp logic ──► Crash khi cột sai!
```

**Các hệ lụy nghiêm trọng**:
* **Không nhất quán**: Đội Frontend phải viết nhiều handler xử lý dữ liệu trả về khác nhau do API này trả `total`, API kia trả `totalCount` hoặc thiếu `hasNextPage`.
* **Rủi ro Crash & Security Leak**: Client truyền `?sortBy=NonExistingColumn` hoặc `?sortBy=DROP TABLE Users;` khiến EF Core throw Exception `Invalid column name` làm lộ cấu trúc bảng DB.
* **Overload Bộ nhớ (RAM Exhaustion)**: Nếu dev lỡ tay dùng `.ToList()` trước khi `.Skip().Take()`, toàn bộ 1,000,000 dòng dữ liệu từ SQL Server sẽ được nạp hết vào RAM của Web Server rồi mới cắt bớt 10 dòng!

---

### 2. Mô hình Kiến trúc Phân trang & Sorting Động Cấp Hệ thống

```text
 ✅ BỘ KHUNG PHÂN TRANG & SẮP XẾP ĐỘNG CHUẨN ENTERPRISE

 Client Request: /api/events?pageIndex=1&pageSize=10&sortBy=price_desc,createdAt_asc
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │     1. PaginationParams DTO       │
                     │  Clamp PageSize: Math.Clamp(1,50) │
                     └─────────────────┬─────────────────┘
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │ 2. Column Mapping Whitelist (Dict)│
                     │    "price"     => e => e.Price    │
                     │    "createdat" => e => e.CreatedAt│
                     └─────────────────┬─────────────────┘
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │  3. QueryableExtensions (LINQ)    │
                     │  ApplySorting() -> OrderBy/ThenBy │
                     │  ToPagedListAsync()               │
                     └─────────────────┬─────────────────┘
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │   4. Executed on SQL Server       │
                     │  ORDER BY Price DESC, CreatedAt   │
                     │  OFFSET 0 ROWS FETCH NEXT 10 ROWS │
                     └─────────────────┬─────────────────┘
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │       5. PagedResult<T> DTO       │
                     │ { Items, PageIndex, PageSize,     │
                     │   TotalCount, TotalPages,         │
                     │   HasPreviousPage, HasNextPage }  │
                     └───────────────────────────────────┘
```

---

### 3. Nguyên lý Deterministic Ordering (Sắp xếp Nhất quán trong SQL Server)

> [!WARNING]
> **Hiện tượng Bỏ sót hoặc Lặp Bản ghi giữa các Trang (Row Jumping Problem)**:
> Khi phân trang dữ liệu trong SQL Server bằng `OFFSET ... FETCH NEXT`, nếu bạn chỉ sắp xếp theo một cột có chứa nhiều giá trị trùng lặp (ví dụ: `Status` hoặc `Category`), SQL Server không đảm bảo thứ tự xuất hiện của các bản ghi có cùng giá trị. Khi người dùng bấm sang Trang 2, một số bản ghi ở Trang 1 có thể xuất hiện lại hoặc bị trôi mất.
> 
> **Giải pháp**: Luôn cấu hình **Default Sort / Fallback Sort** theo cột duy nhất như `Id` hoặc `CreatedAt` (`ThenBy(e => e.Id)`).

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ tập trung triển khai chủ yếu tại 2 tầng: **FlashTicket.Application** và **FlashTicket.Infrastructure** (cùng tầng API Controller).

```text
 FlashTicket.Application
 ├── Common/
 │   ├── Models/
 │   │   └── PaginationParams.cs          ──► Record nhận tham số phân trang & Clamp PageSize
 │   ├── Extensions/
 │   │   └── QueryableExtensions.cs       ──► Generic Extension ApplySorting & ToPagedListAsync
 │   └── DTOs/
 │       └── PagedResult.cs               ──► Nâng cấp Metadata (HasPreviousPage, HasNextPage)
 └── Services/
     ├── EventService.cs                  ──► Refactor GetEventsAsync dùng Whitelist & Dynamic Sort
     └── OrderService.cs                  ──► Refactor GetMyOrdersAsync hỗ trợ Phân trang & Sort
```

---

## ⏱️ Chặng 1: Chuẩn hóa Model Phân trang & Query Parameters Chung (45 phút)

### Bước 1: Tạo record `PaginationParams.cs`

Tạo file mới [PaginationParams.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Models/PaginationParams.cs) trong thư mục `Common/Models/` của tầng `FlashTicket.Application`:

```csharp
namespace FlashTicket.Application.Common.Models;

/// <summary>
/// Model chứa tham số phân trang chuẩn hóa cho mọi Query API
/// </summary>
public record PaginationParams(int PageIndex = 1, int PageSize = 10)
{
    private const int MaxPageSize = 50;

    /// <summary>
    /// Trang hiện tại (Tối thiểu là 1)
    /// </summary>
    public int PageIndex { get; init; } = PageIndex < 1 ? 1 : PageIndex;

    /// <summary>
    /// Kích thước trang (Nằm trong khoảng 1 đến 50)
    /// </summary>
    public int PageSize { get; init; } = Math.Clamp(PageSize, 1, MaxPageSize);
}
```

> [!TIP]
> **Tại sao lại dùng C# `record` & `Math.Clamp`?**:
> `record` giúp đơn giản hóa cú pháp khai báo immutable data. Việc dùng `Math.Clamp(PageSize, 1, MaxPageSize)` đảm bảo cho dù Client truyền `pageSize=-5` hay `pageSize=9999`, hệ thống đều tự động nắn về khoảng an toàn `[1, 50]`.

---

### Bước 2: Nâng cấp `PagedResult<T>` Metadata

Mở file [PagedResult.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/DTOs/PagedResult.cs) và bổ sung các thuộc tính tiện ích cho Frontend:

```csharp
namespace FlashTicket.Application.DTOs;

public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages => (int)Math.Ceiling(TotalCount / (double)PageSize);
    
    /// <summary>
    /// Cho biết có trang trước đó hay không
    /// </summary>
    public bool HasPreviousPage => PageIndex > 1;

    /// <summary>
    /// Cho biết có trang tiếp theo hay không
    /// </summary>
    public bool HasNextPage => PageIndex < TotalPages;

    public PagedResult() { }

    public PagedResult(List<T> items, int pageIndex, int pageSize, int totalCount)
    {
        Items = items;
        PageIndex = pageIndex;
        PageSize = pageSize;
        TotalCount = totalCount;
    }
}
```

---

## ⏱️ Chặng 2: Xây dựng Dynamic Sorting & Pagination Extensions (75 phút)

### Bước 1: Xây dựng Class Extension `QueryableExtensions.cs`

Tạo hoặc cập nhật file [QueryableExtensions.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Common/Extensions/QueryableExtensions.cs) tại tầng `FlashTicket.Application/Common/Extensions/`:

```csharp
using System.Linq.Expressions;
using FlashTicket.Application.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Application.Common.Extensions;

public static class QueryableExtensions
{
    /// <summary>
    /// Áp dụng Sắp xếp Động (Dynamic Sorting) dựa trên Whitelist Column Map an toàn
    /// </summary>
    /// <typeparam name="T">Kiểu dữ liệu Entity/DTO</typeparam>
    /// <param name="query">Cầu truy vấn IQueryable ban đầu</param>
    /// <param name="sortBy">Chuỗi sắp xếp (Ví dụ: "price_desc,createdAt_asc")</param>
    /// <param name="columnMap">Dictionary ánh xạ tên cột client truyền sang Expression an toàn</param>
    /// <param name="defaultSort">Biểu thức sắp xếp mặc định nếu sortBy rỗng hoặc không hợp lệ</param>
    /// <param name="defaultAscending">Chiều sắp xếp mặc định</param>
    public static IQueryable<T> ApplySorting<T>(
        this IQueryable<T> query,
        string? sortBy,
        Dictionary<string, Expression<Func<T, object>>> columnMap,
        Expression<Func<T, object>>? defaultSort = null,
        bool defaultAscending = true)
    {
        if (string.IsNullOrWhiteSpace(sortBy))
        {
            if (defaultSort != null)
            {
                return defaultAscending 
                    ? query.OrderBy(defaultSort) 
                    : query.OrderByDescending(defaultSort);
            }
            return query;
        }

        // Tách các tiêu chuẩn sắp xếp phân cách bởi dấu phẩy (Multi-sort)
        var sortClauses = sortBy.Split(',', StringSplitOptions.RemoveEmptyEntries);
        bool isFirstClause = true;
        IOrderedQueryable<T>? orderedQuery = null;

        foreach (var clause in sortClauses)
        {
            var trimmedClause = clause.Trim();
            bool isDescending = trimmedClause.EndsWith("_desc", StringComparison.OrdinalIgnoreCase);
            
            // Lấy tên cột bằng cách bỏ đuôi _desc hoặc _asc (nếu có)
            string columnName = isDescending 
                ? trimmedClause[..^5] 
                : (trimmedClause.EndsWith("_asc", StringComparison.OrdinalIgnoreCase) ? trimmedClause[..^4] : trimmedClause);

            // Kiểm tra tên cột trong Whitelist Map (Case-insensitive)
            if (!columnMap.TryGetValue(columnName.ToLowerInvariant(), out var expression))
            {
                // Bỏ qua cột không hợp lệ để bảo vệ SQL Injection & DB Schema
                continue;
            }

            if (isFirstClause)
            {
                orderedQuery = isDescending 
                    ? query.OrderByDescending(expression) 
                    : query.OrderBy(expression);
                isFirstClause = false;
            }
            else
            {
                orderedQuery = isDescending 
                    ? orderedQuery!.ThenByDescending(expression) 
                    : orderedQuery!.ThenBy(expression);
            }
        }

        // Nếu xây dựng được mệnh đề sắp xếp từ các cột hợp lệ
        if (orderedQuery != null)
        {
            return orderedQuery;
        }

        // Fallback về Default Sort nếu toàn bộ các cột client truyền vào đều không hợp lệ
        if (defaultSort != null)
        {
            return defaultAscending 
                ? query.OrderBy(defaultSort) 
                : query.OrderByDescending(defaultSort);
        }

        return query;
    }

    /// <summary>
    /// Thực hiện phân trang trực tiếp trên SQL Server via OFFSET ... FETCH NEXT
    /// </summary>
    public static async Task<PagedResult<T>> ToPagedListAsync<T>(
        this IQueryable<T> source,
        int pageIndex,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        pageIndex = pageIndex < 1 ? 1 : pageIndex;
        pageSize = pageSize < 1 ? 10 : pageSize;

        var count = await source.CountAsync(cancellationToken);
        
        var items = await source
            .Skip((pageIndex - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<T>(items, pageIndex, pageSize, count);
    }
}
```

> [!IMPORTANT]
> **Giải thích Chi tiết Thuật toán Dynamic Sorting**:
> 1. `sortBy.Split(',')`: Hỗ trợ sắp xếp nhiều cột cùng lúc (Ví dụ: `price_desc,title_asc`).
> 2. `columnMap.TryGetValue`: Bắt buộc kiểm tra tên cột client gửi lên với `Dictionary` Whitelist. Nếu client truyền `sortBy=hack_database`, hàm sẽ bỏ qua và không sinh LINQ lỗi.
> 3. `isFirstClause`: Cột đầu tiên sử dụng `.OrderBy()` hoặc `.OrderByDescending()`. Các cột tiếp theo phải dùng `.ThenBy()` hoặc `.ThenByDescending()`.

---

## ⏱️ Chặng 3: Áp dụng Đồng bộ cho Events & Orders Controller (60 phút)

### Bước 1: Refactor `EventService.GetEventsAsync`

Mở file [EventService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/EventService.cs) và cập nhật hàm lấy danh sách sự kiện có hỗ trợ Whitelist Sorting & Phân trang:

```csharp
using System.Linq.Expressions;
using FlashTicket.Application.Common.Extensions;
using FlashTicket.Application.Common.Models;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Services;

public class EventService : IEventService
{
    private readonly IEventRepository _eventRepository;

    // Khai báo Whitelist Column Map an toàn cho Event Query
    private static readonly Dictionary<string, Expression<Func<Event, object>>> EventColumnMap = new()
    {
        { "title", e => e.Title },
        { "starttime", e => e.StartTime },
        { "location", e => e.Location },
        { "createdat", e => e.CreatedAt }
    };

    public async Task<PagedResult<EventResponse>> GetEventsAsync(
        PaginationParams paginationParams,
        string? sortBy = null,
        CancellationToken cancellationToken = default)
    {
        var query = _eventRepository.GetQueryable();

        // 1. Áp dụng Dynamic Sorting với Fallback Deterministic Order (CreatedAt DESC)
        query = query.ApplySorting(
            sortBy: sortBy,
            columnMap: EventColumnMap,
            defaultSort: e => e.CreatedAt,
            defaultAscending: false);

        // 2. Chuyển đổi sang DTO và Phân trang 100% tại SQL Server
        var projectedQuery = query.Select(e => new EventResponse
        {
            Id = e.Id,
            Title = e.Title,
            Description = e.Description,
            Location = e.Location,
            StartTime = e.StartTime,
            EndTime = e.EndTime,
            CreatedAt = e.CreatedAt
        });

        return await projectedQuery.ToPagedListAsync(
            paginationParams.PageIndex,
            paginationParams.PageSize,
            cancellationToken);
    }
}
```

---

### Bước 2: Refactor `OrderService.GetMyOrdersAsync`

Mở file [OrderService.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Services/OrderService.cs) để hỗ trợ phân trang danh sách đơn hàng cá nhân của User:

```csharp
using System.Linq.Expressions;
using FlashTicket.Application.Common.Extensions;
using FlashTicket.Application.Common.Models;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Services;

public class OrderService : IOrderService
{
    private readonly IOrderRepository _orderRepository;

    // Whitelist Map cho Order
    private static readonly Dictionary<string, Expression<Func<Order, object>>> OrderColumnMap = new()
    {
        { "totalprice", o => o.TotalPrice },
        { "status", o => o.Status },
        { "createdat", o => o.CreatedAt }
    };

    public async Task<PagedResult<OrderResponse>> GetMyOrdersAsync(
        Guid userId,
        PaginationParams paginationParams,
        string? sortBy = null,
        CancellationToken cancellationToken = default)
    {
        var query = _orderRepository.GetQueryable()
            .Where(o => o.UserId == userId);

        // Áp dụng Sorting
        query = query.ApplySorting(
            sortBy: sortBy,
            columnMap: OrderColumnMap,
            defaultSort: o => o.CreatedAt,
            defaultAscending: false);

        // Project & Paging
        var projectedQuery = query.Select(o => new OrderResponse
        {
            Id = o.Id,
            UserId = o.UserId,
            EventId = o.EventId,
            TotalPrice = o.TotalPrice,
            Status = o.Status.ToString(),
            CreatedAt = o.CreatedAt
        });

        return await projectedQuery.ToPagedListAsync(
            paginationParams.PageIndex,
            paginationParams.PageSize,
            cancellationToken);
    }
}
```

---

### Bước 3: Kiểm thử HTTP Endpoints với Postman

Mở Postman và thực hiện 3 kịch bản kiểm thử quan trọng:

#### Kịch bản 1: Phân trang vượt ngưỡng (Over-boundary Clamp Test)
* **API**: `GET /api/events?pageIndex=1&pageSize=1000`
* **Kỳ vọng**: 
  * Response HTTP 200 OK.
  * Metadata `pageSize` trong JSON trả về tự động được nắn về `50`.

#### Kịch bản 2: Sắp xếp nhiều tiêu chí (Multi-criteria Sorting Test)
* **API**: `GET /api/orders/my-orders?pageIndex=1&pageSize=10&sortBy=totalPrice_desc,createdAt_asc`
* **Kỳ vọng**:
  * SQL Query được sinh ra chứa: `ORDER BY [o].[TotalPrice] DESC, [o].[CreatedAt] ASC`.
  * Các đơn hàng có giá trị cao nhất xếp lên đầu; nếu cùng giá trị thì đơn tạo trước xếp lên trước.

#### Kịch bản 3: Chống SQL Injection / Tên cột không hợp lệ (Invalid Column Defense Test)
* **API**: `GET /api/events?sortBy=hack_database_column`
* **Kỳ vọng**:
  * System KHÔNG bị crash hay quăng ngoại lệ `500 Internal Server Error`.
  * Hệ thống tự động bỏ qua cột `hack_database_column` và fallback an toàn về `defaultSort` (`CreatedAt DESC`).

---

## 💡 Lời khuyên của Mentor (Best Practices)

1. **Luôn có Sắp xếp Mặc định (Deterministic Ordering)**: Khi phân trang trên SQL Server, nếu không có mệnh đề `ORDER BY` rõ ràng (hoặc sắp xếp theo cột có nhiều giá trị trùng lặp), thứ tự các bản ghi giữa các trang có thể bị nhảy lộn xộn. Luôn đảm bảo fallback về `Id` hoặc `CreatedAt`.
2. **Ưu tiên Case-Insensitive Key trong Whitelist Dictionary**: Luôn gọi `.ToLowerInvariant()` khi đưa tên cột vào Dictionary và khi tìm kiếm `TryGetValue` từ Query String để tránh lỗi phân biệt chữ hoa/thường (`Title` vs `title`).
3. **Project DTO trước khi Skip/Take**: Hãy thực hiện `.Select()` DTO hoặc `.ProjectTo<T>()` trước khi gọi `.ToPagedListAsync()` để EF Core chỉ SQL `SELECT` đúng các cột cần thiết, giúp tiết kiệm băng thông truyền tải giữa DB Server và Web App.

---

## ✅ Checklist hoàn thành Buổi 13

- [ ] Tạo `PaginationParams.cs` record với `Math.Clamp` giới hạn MaxPageSize = 50.
- [ ] Cập nhật `PagedResult<T>` bổ sung `HasPreviousPage` và `HasNextPage`.
- [ ] Tạo `QueryableExtensions.cs` chứa generic method `ApplySorting<T>`.
- [ ] Xây dựng cơ chế Whitelist Column Map bằng `Dictionary<string, Expression<Func<T, object>>>`.
- [ ] Tạo generic extension `ToPagedListAsync<T>` thực thi `Skip/Take` trên `IQueryable`.
- [ ] Refactor `EventService.GetEventsAsync` tích hợp Dynamic Sorting & Pagination.
- [ ] Refactor `OrderService.GetMyOrdersAsync` tích hợp Phân trang lịch sử đơn hàng.
- [ ] Test Postman kịch bản Clamping PageSize (`pageSize=1000` $\rightarrow$ 50).
- [ ] Test Postman kịch bản Multi-sort (`sortBy=price_desc,createdAt_asc`).
- [ ] Test Postman kịch bản Invalid Column (`sortBy=hack_db` $\rightarrow$ Fallback safe sort).

---

**Kết thúc Buổi 13 – Thiết kế Giải pháp Phân trang & Sắp xếp Chuẩn RESTful Cấp Hệ thống**
