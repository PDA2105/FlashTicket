# Buổi 2: Thiết kế Database Schema & EF Core Code First

## Mục tiêu buổi học

Chào mừng bạn trở lại bàn làm việc.

Đúng 3 tiếng tập trung cao độ tối nay sẽ quyết định **"xương sườn"** của toàn bộ hệ thống **FlashTicket**.

Hôm nay chúng ta sẽ làm việc với tầng cốt lõi:

- Domain Layer
- Infrastructure Layer

> Tuyệt đối không đứng từ SQL Server tạo bảng rồi kéo vào code.
>
> Một Software Architect luôn thiết kế từ **Code → Database** bằng phương pháp **Code First** để làm chủ thực thể và kiến trúc hệ thống.

---

# 🗺️ Bản đồ thiết kế Database (Database Schema)

Hệ thống săn vé **FlashTicket** gồm 4 bảng cốt lõi:

## User

| Cột | Kiểu dữ liệu |
|------|-------------|
| Id | int |
| Name | string |
| Email | string |
| PasswordHash | string |
| Role | Admin / Customer |
| CreatedAt | DateTime |

---

## Event

| Cột | Kiểu dữ liệu |
|------|-------------|
| Id | int |
| Title | string |
| Description | string |
| Location | string |
| StartTime | DateTime |
| EndTime | DateTime |
| CreatedAt | DateTime |

---

## Ticket

| Cột | Kiểu dữ liệu |
|------|-------------|
| Id | int |
| EventId | FK |
| TicketType | VIP / Standard |
| Price | decimal |
| TotalQuantity | int |
| AvailableQuantity | int |

> **AvailableQuantity** là trường cực kỳ quan trọng để kiểm tra vé còn hay đã hết.

---

## Order

| Cột | Kiểu dữ liệu |
|------|-------------|
| Id | int |
| UserId | FK |
| TicketId | FK |
| Quantity | int |
| TotalPrice | decimal |
| Status | Pending / Paid / Cancelled |
| CreatedAt | DateTime |

---

# 🔗 Quan hệ giữa các bảng

## Event ↔ Ticket

- Một Event có nhiều Ticket
- Một Ticket thuộc một Event

Quan hệ:

```text
Event (1) -------- (N) Ticket
```

---

## User ↔ Order

- Một User có nhiều Order
- Một Order thuộc một User

Quan hệ:

```text
User (1) -------- (N) Order
```

---

## Ticket ↔ Order

- Một Ticket có nhiều Order
- Một Order thuộc một Ticket

Quan hệ:

```text
Ticket (1) -------- (N) Order
```

---

# 🛠️ Nhiệm vụ thực thi trong 3 tiếng

## ⏱️ Chặng 1: Xây dựng Entity ở tầng FlashTicket.Domain (60 phút)

### Bước 1: Tạo thư mục

```text
FlashTicket.Domain
│
└── Entities
    ├── User.cs
    ├── Event.cs
    ├── Ticket.cs
    └── Order.cs
```

---

### Bước 2: Viết các Entity

Tạo các class:

- User.cs
- Event.cs
- Ticket.cs
- Order.cs

---

### Bước 3: Khai báo Navigation Properties

#### Event

```csharp
public ICollection<Ticket> Tickets { get; set; }
```

#### User

```csharp
public ICollection<Order> Orders { get; set; }
```

#### Ticket

```csharp
public ICollection<Order> Orders { get; set; }
```

#### Order

```csharp
public User User { get; set; }

public Ticket Ticket { get; set; }
```

---

# ⏱️ Chặng 2: Cấu hình EF Core ở tầng FlashTicket.Infrastructure (60 phút)

## Cài đặt NuGet Packages

Cài các package sau:

```powershell
Microsoft.EntityFrameworkCore.SqlServer

Microsoft.EntityFrameworkCore.Tools
```

---

## Tạo DbContext

Tạo file:

```text
FlashTicket.Infrastructure
│
└── Data
    └── FlashTicketDbContext.cs
```

Ví dụ:

```csharp
public class FlashTicketDbContext : DbContext
{
    public FlashTicketDbContext(
        DbContextOptions<FlashTicketDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users { get; set; }

    public DbSet<Event> Events { get; set; }

    public DbSet<Ticket> Tickets { get; set; }

    public DbSet<Order> Orders { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
    }
}
```

---

## Sử dụng Fluent API

Không dùng Data Annotations.

Toàn bộ cấu hình thực hiện trong:

```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
}
```

---

### Cấu hình Event

Ví dụ:

```csharp
modelBuilder.Entity<Event>(entity =>
{
    entity.HasKey(e => e.Id);

    entity.Property(e => e.Title)
        .IsRequired()
        .HasMaxLength(250);

    entity.Property(e => e.Location)
        .IsRequired()
        .HasMaxLength(250);
});
```

---

### Cấu hình Event - Ticket

```csharp
modelBuilder.Entity<Ticket>()
    .HasOne(t => t.Event)
    .WithMany(e => e.Tickets)
    .HasForeignKey(t => t.EventId);
```

---

### Cấu hình User - Order

```csharp
modelBuilder.Entity<Order>()
    .HasOne(o => o.User)
    .WithMany(u => u.Orders)
    .HasForeignKey(o => o.UserId);
```

---

### Cấu hình Ticket - Order

```csharp
modelBuilder.Entity<Order>()
    .HasOne(o => o.Ticket)
    .WithMany(t => t.Orders)
    .HasForeignKey(o => o.TicketId);
```

---

# ⏱️ Chặng 3: Kết nối và Migration ở tầng FlashTicket.API (60 phút)

## Khai báo Connection String

Mở file:

```text
appsettings.json
```

Ví dụ:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=FlashTicketDb;Trusted_Connection=True;TrustServerCertificate=True"
  }
}
```

---

## Đăng ký DbContext bằng Dependency Injection

Mở file:

```csharp
Program.cs
```

Thêm:

```csharp
builder.Services.AddDbContext<FlashTicketDbContext>(options =>
{
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"));
});
```

---

## Tạo Migration

Mở Package Manager Console.

### Chọn Default Project

```text
FlashTicket.Infrastructure
```

---

### Tạo Migration

```powershell
Add-Migration InitialCreate
```

---

### Cập nhật Database

```powershell
Update-Database
```

---

# ✅ Kết quả cần đạt sau buổi học

Sau khi hoàn thành buổi 2, bạn phải có:

- Entity đầy đủ cho User, Event, Ticket, Order.
- FlashTicketDbContext hoạt động.
- Fluent API cấu hình toàn bộ quan hệ.
- SQL Server tự sinh database bằng EF Core Code First.
- Migration đầu tiên: InitialCreate.
- Database FlashTicketDb được tạo thành công.

---

# 🎯 Checklist hoàn thành

- [ ] Tạo thư mục Entities
- [ ] Tạo User.cs
- [ ] Tạo Event.cs
- [ ] Tạo Ticket.cs
- [ ] Tạo Order.cs
- [ ] Cài EF Core SqlServer
- [ ] Cài EF Core Tools
- [ ] Tạo FlashTicketDbContext
- [ ] Cấu hình Fluent API
- [ ] Khai báo Connection String
- [ ] Đăng ký DbContext bằng DI
- [ ] Add-Migration InitialCreate
- [ ] Update-Database
- [ ] Kiểm tra Database được tạo thành công

---

**Kết thúc Buổi 2 – Thiết kế Database Schema & EF Core Code First**