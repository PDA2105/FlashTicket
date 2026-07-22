# Hướng Dẫn Kiến Trúc Phần Mềm (Software Architecture Guidelines)

Tài liệu này quy chuẩn hóa cách phân chia kiến trúc, quản lý luồng dữ liệu (Data Flow) và thiết kế hệ thống trong dự án **FlashTicket** theo chuẩn **Clean Architecture**.

---

## 🏗️ 1. Nguyên Tắc Cốt Lõi (Clean Architecture)

Kiến trúc Clean Architecture chia hệ thống thành các tầng hình tròn đồng tâm. Quy tắc bất biến là: **Mọi sự phụ thuộc phải hướng vào trong (Inward Dependency Rule)**. Các tầng bên trong không bao giờ được phép tham chiếu hoặc biết về sự tồn tại của các tầng bên ngoài.

```text
  [Tầng API/Presentation]
          ↓
  [Tầng Application] ── (Chỉ làm việc qua Interfaces)
          ↓
    [Tầng Domain] ───── (Tinh khiết, không phụ thuộc)
          ↑
  [Tầng Infrastructure]
```

---

## 📂 2. Quy Định Thiết Kế Từng Tầng

### 2.1 Tầng Domain (Core)
* **Nhiệm vụ**: Chứa logic nghiệp vụ cốt lõi, độc lập hoàn toàn với database, framework hay thư viện ngoài.
* **Quy tắc thiết kế Thực thể (Domain Entities)**:
  * Tránh thiết kế thực thể "thiếu máu" (Anemic Domain Model) chỉ gồm các getters/setters thuần túy. Hãy thiết kế **Rich Domain Model**.
  * Encapsulation: Các trường trạng thái nhạy cảm phải được khai báo với `private set` hoặc `protected set`. Chỉ thay đổi trạng thái của Entity qua các phương thức hành động (Domain Behaviors).
  * Ví dụ:
    ```csharp
    // SAI (Anemic Model)
    public class Order { public string Status { get; set; } }
    order.Status = "Paid";

    // ĐÚNG (Rich Model)
    public class Order 
    { 
        public string Status { get; private set; } = "Pending";
        public void CompletePayment() 
        {
            if (Status != "Pending") throw new InvalidOperationException("Chỉ đơn hàng chờ mới được thanh toán.");
            Status = "Paid";
        }
    }
    order.CompletePayment();
    ```

### 2.2 Tầng Application (Use Cases)
* **Nhiệm vụ**: Chứa luồng công việc (Application Workflow), điều phối các thực thể Domain để giải quyết yêu cầu cụ thể.
* **Quy tắc thiết kế**:
  * Giao tiếp qua **Interfaces**: Application định nghĩa các giao tiếp (ví dụ `IUnitOfWork`, `IEmailService`). Việc triển khai thực tế sẽ nằm ở tầng Infrastructure.
  * Tách biệt Read/Write (CQRS):
    * **Command** (Ghi/Sửa/Xóa dữ liệu): Thực hiện các thay đổi trạng thái, kiểm tra ràng buộc nghiệp vụ.
    * **Query** (Đọc dữ liệu): Chỉ lấy dữ liệu hiển thị, không thay đổi trạng thái, tối ưu hóa tốc độ.
  * Sử dụng **DTOs**: Luôn nhận dữ liệu qua Request DTO và trả về qua Response DTO. DTO phải được định nghĩa bằng `record` để đảm bảo tính bất biến (Immutability).

### 2.3 Tầng Infrastructure (Hạ Tầng)
* **Nhiệm vụ**: Chứa các phần mã liên quan đến kỹ thuật, kết nối DB, API bên thứ ba, cấu hình phần cứng.
* **Quy tắc thiết kế**:
  * Không chứa Business Logic. Chỉ thực hiện nhiệm vụ Persistence hoặc Integrations.
  * Mọi xử lý ở đây phải implement các Interface của tầng Application.

### 2.4 Tầng API (Presentation)
* **Nhiệm vụ**: Điểm giao tiếp HTTP với Client.
* **Quy tắc thiết kế**:
  * **Thin Controllers**: Controllers chỉ chịu trách nhiệm nhận request, gọi xuống Application và định dạng Response. Không viết logic kiểm tra dữ liệu hay tính toán nghiệp vụ tại đây.
  * Sử dụng **Global Exception Handling** để chuyển hóa các lỗi thành các JSON Response định dạng chuẩn.

---

## 🔄 3. Quản Lý Luồng Dữ Liệu (Data Flow)

Mỗi Request từ Client đi qua hệ thống theo quy trình:

```text
Client ──[HTTP Request]──> API Controller 
                              │
                    (Ánh xạ sang DTO Request)
                              │
                              ▼
                      Application Layer ──(Gọi Domain Entities để xử lý logic)
                              │
                    (Lưu trạng thái qua UnitOfWork)
                              │
                              ▼
                    Infrastructure Layer ──(Lưu vào Database SQL Server)
                              │
                   (Trả về kết quả thành công)
                              │
                              ▼
API Controller ──[HTTP Response (DTO)]──> Client
```

Tuyệt đối không bỏ qua các tầng (ví dụ: API Controller gọi trực tiếp DbContext của Infrastructure là vi phạm kiến trúc nghiêm trọng).
