# Buổi 7: Core Domain - Quản lý Sự kiện & Loại vé (Event & Ticket Management), Phân trang & Filtering

## Chủ đề: Nghiệp vụ Core Domain - Event & Ticket, AutoMapper, Pagination & Query Filtering dưới Database

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn bước sang **Buổi 7**! Chúng ta đã hoàn thành toàn bộ hạ tầng bảo vệ cho FlashTicket (Database, Generic Repository & Unit of Work, Global Exception Middleware, JWT Authentication, Role Authorization và FluentValidation). Từ hôm nay, chúng ta sẽ tập trung hoàn toàn vào **Nghiệp vụ cốt lõi (Core Domain)**.

Mục tiêu chính của FlashTicket là ứng dụng bán vé sự kiện trực tuyến chịu tải lớn. Để chuẩn bị cho bài toán concurrency (đồng thời) khi đặt vé ở các buổi sau, tối nay chúng ta cần xây dựng bộ API quản lý Event và Ticket cực kỳ chuẩn mực về mặt **Data Mapping**, **Pagination** và **Filtering**.

---

## 🔑 Tư duy kiến trúc (Mental Model)

### 1. DTO Mapping (Chuyển đổi dữ liệu)
Không bao giờ trả trực tiếp Entity (như `Event` hay `Ticket`) ra ngoài API để tránh rò rỉ cấu trúc DB hoặc dính lỗi Circular Reference (vòng lặp JSON khi include navigation properties). Ta sẽ dùng DTOs kết hợp với **AutoMapper** hoặc **Mapster**. Ở đây chúng ta sẽ sử dụng AutoMapper để map tự động và sạch sẽ.

```text
Database Entities (Event, Ticket) <──[AutoMapper Profile]──> Application DTOs (EventResponse, TicketResponse)
```

### 2. Pagination & Filtering (Phân trang & Lọc) dưới Database
Một ứng dụng bán vé có thể có hàng chục nghìn sự kiện. Việc `SELECT * FROM Events` rồi `.ToList()` lên RAM của Server là thảm họa performance. Chúng ta phải thực hiện phân trang và lọc dữ liệu trực tiếp dưới Database ở tầng `IQueryable` trước khi gọi `.ToListAsync()`.

```text
Client Request (?searchTerm=music&pageIndex=1)
      │
      ▼
EventController (Nhận parameters)
      │
      ▼
EventService (Đẩy parameters xuống Repository)
      │
      ▼
EventRepository (Xây dựng IQueryable -> Áp dụng Where, OrderBy, Skip, Take)
      │
      ▼
SQL Server (Chỉ SELECT và trả về đúng số dòng của trang hiện tại - ví dụ 10 dòng)
```

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ tác động chủ yếu lên tầng **Application**, **Infrastructure** và **API**.

---

## ⏱️ Chặng 1: Thiết kế DTOs & Cấu hình Mapping (45 phút)

### Bước 1: Cài đặt package AutoMapper
Cài đặt package `AutoMapper` vào tầng **Application** để hỗ trợ chuyển đổi dữ liệu tự động giữa Entity và DTO.
(Chúng ta cũng sẽ đăng ký AutoMapper trong DI Container tại tầng API ở phần sau).

### Bước 2: Tạo các DTO trong `Application/DTOs/Events/`
Tạo các class DTO mới để trao đổi dữ liệu:
1. **`CreateTicketInEventRequest.cs`**: Dữ liệu của từng loại vé đi kèm khi tạo sự kiện.
2. **`CreateEventRequest.cs`**: Dữ liệu gửi lên khi tạo sự kiện (gồm danh sách `CreateTicketInEventRequest`).
3. **`TicketResponse.cs`**: Thông tin loại vé chi tiết trả về cho Client.
4. **`EventResponse.cs`**: Dữ liệu chi tiết của Event kèm danh sách các `TicketResponse`.
5. **`EventSummaryResponse.cs`**: Dữ liệu rút gọn cho danh sách/phân trang (không kèm danh sách vé chi tiết để tối ưu RAM).
6. **`EventQueryParameters.cs`**: Tham số tìm kiếm, lọc thời gian, sắp xếp và phân trang.
7. **`PagedResult.cs`**: Lớp dùng chung đại diện cho kết quả phân trang (`Items`, `PageIndex`, `PageSize`, `TotalCount`, `TotalPages`).

### Bước 3: Cấu hình Mapping Profile
Tạo class `EventMappingProfile` kế thừa `Profile` của AutoMapper để định nghĩa ánh xạ:
- `CreateEventRequest` $\rightarrow$ `Event`
- `CreateTicketInEventRequest` $\rightarrow$ `Ticket`
- `Event` $\rightarrow$ `EventResponse`
- `Event` $\rightarrow$ `EventSummaryResponse`
- `Ticket` $\rightarrow$ `TicketResponse`

---

## ⏱️ Chặng 2: Xây dựng Event Business Logic & CRUD (75 phút)

### Bước 1: Khai báo Interface Repository & Service
1. **`IEventRepository`**: Khai báo các phương thức nghiệp vụ đọc/ghi chuyên sâu của Event:
   - `GetByIdWithTicketsAsync(Guid id)`: Eager loading danh sách vé.
   - `GetEventsPagedAsync(EventQueryParameters parameters)`: Lọc và phân trang Event dưới Database.
2. **`IEventService`**: Định nghĩa các Use Case nghiệp vụ cho Client:
   - `CreateEventAsync(CreateEventRequest request)`: Chỉ Admin được gọi.
   - `GetEventByIdAsync(Guid id)`: Xem chi tiết kèm thông tin vé.
   - `GetEventsAsync(EventQueryParameters parameters)`: Phân trang danh sách sự kiện công khai.

### Bước 2: Hiện thực hóa Repository tại tầng Infrastructure
Tại `EventRepository.cs`, triển khai các phương thức truy vấn:
- `GetByIdWithTicketsAsync`: Dùng `.Include(e => e.Tickets)` để SQL Server chỉ JOIN đúng 1 câu lệnh, ngăn chặn N+1 Query.
- `GetEventsPagedAsync`: Xây dựng biểu thức truy vấn từ khóa (`SearchTerm`), lọc theo khoảng thời gian (`StartDate` $\le$ `StartTime` $\le$ `EndDate`), sắp xếp động (`SortBy`) và phân trang.

### Bước 3: Hiện thực hóa EventService tại tầng Application
Tại `EventService.cs`, implement `IEventService`:
- Khi tạo Event, Map `CreateEventRequest` sang `Event`. Duyệt qua các vé khởi tạo, gán `AvailableQuantity = TotalQuantity` và liên kết `EventId`.
- Lưu tất cả thông qua Unit of Work (`SaveChangesAsync()`). Nhờ có Unit of Work, Event và các Tickets tương ứng sẽ được lưu vào database dưới **cùng một Transaction duy nhất** (Đảm bảo tính Atomicity).

---

## ⏱️ Chặng 3: Triển khai Pagination, Filtering & Controller (60 phút)

### Bước 1: Tạo Extension Method `ToPagedListAsync` ở Infrastructure
Viết extension method `ToPagedListAsync` cho `IQueryable<T>` để tính tổng số dòng (`CountAsync()`) và lấy dữ liệu trang hiện tại (`Skip().Take().ToListAsync()`) trực tiếp tại database. Điều này giúp tái sử dụng logic phân trang ở mọi repository khác.

### Bước 2: Cập nhật Validator cho Event
Cập nhật `CreateEventRequestValidator` để kiểm soát chặt chẽ dữ liệu đầu vào:
- Tiêu đề sự kiện không quá 250 ký tự.
- Địa điểm không trống.
- Thời gian bắt đầu phải lớn hơn thời gian hiện tại (`DateTime.UtcNow`).
- Thời gian kết thúc phải lớn hơn thời gian bắt đầu.
- Xác thực danh sách vé: Mỗi loại vé phải có giá lớn hơn 0 và số lượng phát hành lớn hơn 0.

### Bước 3: Hoàn thiện API Controller
Mở [EventController.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Controllers/EventController.cs) và tích hợp `IEventService`:
- `POST /api/events`: Yêu cầu Role Admin (`[Authorize(Roles = "Admin")]`), gọi service tạo Event, trả về `201 Created`.
- `GET /api/events`: Public API, nhận `[FromQuery] EventQueryParameters parameters`, trả về dữ liệu phân trang `PagedResult<EventSummaryResponse>`.
- `GET /api/events/{id}`: Public API, trả về thông tin chi tiết sự kiện `EventResponse`.

---

## ✅ Kết quả cần đạt sau buổi học

Sau khi kết thúc buổi 7, bạn phải hoàn thành:
1. **Kiến trúc DTO sạch sẽ**: Không trả trực tiếp Entity ra ngoài API.
2. **Khởi tạo dữ liệu đồng bộ**: Tạo Event và tự động tạo luôn danh sách loại vé trong cùng một Database Transaction.
3. **Phân trang & Lọc tối ưu**: SQL Server chỉ thực thi câu lệnh SQL có `OFFSET` và `FETCH NEXT` (Skip/Take), không load toàn bộ bảng lên RAM.
4. **Phân quyền chuẩn RESTful API**: API tạo sự kiện được bảo vệ bằng `[Authorize(Roles = "Admin")]`, API đọc được công khai.

---

## 🎯 Checklist hoàn thành

- [ ] Cài đặt package AutoMapper (phiên bản phù hợp .NET 10)
- [ ] Thiết kế các DTOs cho Event & Ticket trong thư mục `DTOs/Events/`
- [ ] Tạo `EventMappingProfile` cấu hình map dữ liệu
- [ ] Định nghĩa `PagedResult<T>` dùng chung cho phân trang
- [ ] Triển khai `IQueryable.ToPagedListAsync()` ở tầng Infrastructure
- [ ] Khai báo và hiện thực các hàm nghiệp vụ ở `IEventRepository` / `EventRepository`
- [ ] Khai báo và hiện thực `IEventService` / `EventService`
- [ ] Cập nhật `CreateEventRequestValidator` xác thực cả danh sách vé khởi tạo
- [ ] Đăng ký AutoMapper và EventService trong `Program.cs`
- [ ] Hoàn thiện `EventController.cs` với đầy đủ RESTful routes và Authorization
- [ ] Build thành công toàn bộ hệ thống bằng `dotnet build` và kiểm thử API hoạt động chuẩn xác

---

**Kết thúc Buổi 7 – Core Domain - Quản lý Sự kiện & Loại vé, Phân trang & Filtering**
