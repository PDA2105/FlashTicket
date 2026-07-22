# Hướng Dẫn Cơ Sở Dữ Liệu & EF Core (Database Guidelines)

Tài liệu này quy chuẩn hóa cách thiết kế Cơ sở dữ liệu (Database Schema), quản lý Migration và tối ưu hóa hiệu năng truy vấn thông qua **Entity Framework Core (EF Core)** trong dự án **FlashTicket**.

---

## 📐 1. Quy Chuẩn Thiết Kế Database Schema

* **Đặt tên Bảng (Tables)**: Tên bảng phải ở dạng số nhiều và sử dụng **PascalCase** (khớp với tên Class thực thể trong Domain). Ví dụ: `Users`, `Events`, `Tickets`, `Orders`.
* **Khóa chính (Primary Key)**: Khóa chính phải luôn được đặt tên là `Id` và sử dụng kiểu dữ liệu `Guid` (đối với hệ thống phân tán, tránh trùng lặp khi đồng bộ) hoặc `int` tự tăng (đối với các bảng nhỏ, dữ liệu tĩnh).
* **Khóa ngoại (Foreign Key)**: Đặt tên theo dạng `TênBảng+Id` (số ít). Ví dụ: `EventId`, `UserId`.
* **Đồng nhất kiểu dữ liệu**:
  * Chuỗi ký tự (String) có giới hạn: Phải khai báo độ dài tối đa bằng Fluent API (ví dụ: `.HasMaxLength(250)`), tránh để EF Core tự tạo cột kiểu `nvarchar(max)` gây lãng phí tài nguyên đĩa cứng.
  * Tiền tệ (Money, Price): Luôn sử dụng kiểu dữ liệu `decimal(18,2)` để tránh sai số dấu phẩy động.

---

## ⚙️ 2. Cấu Hình EF Core Qua Fluent API

Tất cả cấu hình quan hệ giữa các bảng, cấu hình cột phải được tách biệt hoàn toàn khỏi tầng Domain. Hãy viết trong file `DbContext` hoặc tách riêng thành các file cấu hình `EntityTypeConfiguration` ở tầng **Infrastructure**.

```csharp
// ĐÚNG - Cấu hình Fluent API ở tầng Infrastructure
public class EventConfiguration : IEntityTypeConfiguration<Event>
{
    public void Configure(EntityTypeBuilder<Event> builder)
    {
        builder.ToTable("Events");
        builder.HasKey(x => x.Id);
        
        builder.Property(x => x.Title)
            .IsRequired()
            .HasMaxLength(250);
            
        // Cấu hình quan hệ Một - Nhiều (Một Event có nhiều Tickets)
        builder.HasMany(x => x.Tickets)
            .WithOne(x => x.Event)
            .HasForeignKey(x => x.EventId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
```

---

## ⚡ 3. Tối Ưu Hóa Truy Vấn (Performance Optimization)

Hiệu năng của Backend phụ thuộc rất nhiều vào cách viết truy vấn xuống Database. Hãy tuân thủ nghiêm ngặt các quy tắc sau:

### 3.1 AsNoTracking cho các truy vấn chỉ đọc (Read-only)
Khi bạn chỉ cần lấy dữ liệu để trả về cho Client hiển thị (không cập nhật hay chỉnh sửa), hãy thêm `.AsNoTracking()` vào truy vấn:
```csharp
// Tối ưu hóa cực lớn cho RAM và CPU của Server
var events = await _dbContext.Events
    .AsNoTracking()
    .ToListAsync();
```

### 3.2 Tải dữ liệu liên quan (Eager Loading vs Lazy Loading)
* Không sử dụng Lazy Loading (Tự động tải dữ liệu khi truy cập thuộc tính ảo) vì rất dễ dắt tới lỗi **N+1 queries** (gọi 1 câu lệnh lấy danh sách và lặp thêm N câu lệnh lấy chi tiết quan hệ).
* Sử dụng **Eager Loading** bằng cách khai báo rõ ràng các bảng cần gộp (`Include`) ngay trong truy vấn:
  ```csharp
  // Lấy Event kèm danh sách các Ticket tương ứng
  var eventWithTickets = await _dbContext.Events
      .Include(e => e.Tickets)
      .FirstOrDefaultAsync(e => e.Id == id);
  ```

### 3.3 Phân trang (Pagination)
Tuyệt đối không lấy toàn bộ dữ liệu của một bảng lớn trả về client. Bắt buộc phải áp dụng phân trang bằng cách sử dụng `.Skip()` và `.Take()`:
```csharp
var pagedEvents = await _dbContext.Events
    .Skip((pageNumber - 1) * pageSize)
    .Take(pageSize)
    .ToListAsync();
```

---

## 🔄 4. Quy Tắc Giao Dịch (Transactions) và Migrations

* **Quản lý Migrations**:
  * Các file Migration phải được sinh ra từ CLI (`Add-Migration`) và kiểm tra kỹ file C# sinh ra trước khi chạy lệnh update DB.
  * Tên Migration phải mô tả rõ ràng hành động (Ví dụ: `AddTicketsTable`, `AddRoleToUser`).
* **Unit of Work và Transactions**:
  * Luôn gom nhiều hành động ghi dữ liệu vào một Transaction duy nhất. Chỉ gọi `SaveChangesAsync()` một lần duy nhất ở cuối Use Case (thông qua Unit of Work) để đảm bảo tính nhất quán dữ liệu (Atomicity - All or Nothing). Nếu một hành động thất bại, toàn bộ các hành động trước đó trong phiên làm việc sẽ được rollback lại.
