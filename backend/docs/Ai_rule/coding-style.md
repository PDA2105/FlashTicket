# Hướng Dẫn Phong Cách Viết Code (Coding Style Guidelines)

Tài liệu này quy định các tiêu chuẩn về phong cách viết code, đặt tên, cấu trúc file và phong cách phát triển phần mềm bằng ngôn ngữ **C#** trong dự án **FlashTicket**.

---

## 🏷️ 1. Quy Tắc Đặt Tên (Naming Conventions)

Tuân thủ quy chuẩn đặt tên chuẩn của Microsoft .NET:

| Thành phần | Định dạng | Ví dụ | Lưu ý |
|---|---|---|---|
| **Class, Record, Struct, Enum** | PascalCase | `UserRepository`, `EventController` | Không viết tắt vô nghĩa. |
| **Interface** | PascalCase | `IUnitOfWork`, `IPasswordHasher` | Bắt đầu bằng chữ **`I`**. |
| **Method (Hàm)** | PascalCase | `CreateTicket()`, `VerifyPassword()` | Đặt tên theo dạng **Động từ + Danh từ**. |
| **Property (Thuộc tính)** | PascalCase | `CreatedAt`, `EmailAddress` | Tránh đặt tên trùng với Class. |
| **Local Variable (Biến cục bộ)** | camelCase | `existingUser`, `passwordHash` | Tên biến phải rõ nghĩa. |
| **Private Field** | _camelCase | `_unitOfWork`, `_passwordHasher` | Bắt đầu bằng dấu gạch dưới **`_`**. |
| **Constant (Hằng số)** | PascalCase | `Admin`, `Customer` | Khai báo trong class cấu hình hoặc static class. |

---

## 🧱 2. Cấu Trúc Và Tổ Chức File C#

### 2.1 Cấu trúc bên trong một Class
Hãy sắp xếp các thành phần trong file theo thứ tự từ trên xuống dưới để dễ đọc:
1. Private/Protected Fields (`_unitOfWork`).
2. Constructor (Hàm khởi tạo).
3. Public Properties (Thuộc tính công khai).
4. Public Methods (Phương thức nghiệp vụ chính).
5. Private/Helper Methods (Phương thức hỗ trợ bên trong).

### 2.2 Quy tắc viết Code ngắn gọn (Clean Code)
* **Kích thước Class**: Tránh viết các "God Class" chứa hàng ngàn dòng code. Hãy tách nhỏ lớp theo nguyên lý Single Responsibility Principle (SRP).
* **Kích thước Method**: Một hàm tốt nhất không nên dài quá 30 dòng. Nếu hàm quá dài, hãy tách nhỏ thành các hàm phụ trợ (`private helper methods`).

---

## 🔄 3. Quy Tắc Lập Trình Bất Đồng Bộ (Async/Await)

Trong .NET Core, lập trình bất đồng bộ giúp hệ thống chịu tải tốt hơn nhờ giải phóng thread của CPU trong lúc chờ I/O (Database, Network).
* **Luôn sử dụng Async/Await xuyên suốt**: Từ API Controller $\rightarrow$ Application Service $\rightarrow$ Repositories.
* **Không chặn luồng (Avoid Blocking)**: Tuyệt đối không dùng `.Result`, `.Wait()` hoặc `.GetAwaiter().GetResult()` vì dễ gây lỗi nghẽn cổ chai (Deadlock) hệ thống.
* **Tên phương thức Async**: Các hàm bất đồng bộ bắt buộc phải có hậu tố `Async` ở cuối tên (Ví dụ: `SaveChangesAsync`, `GetByIdAsync`).
* **CancellationToken**: Khi gọi các tác vụ I/O nặng hoặc lâu, nên truyền `CancellationToken` từ Controller xuống để hủy tác vụ kịp thời nếu Client ngắt kết nối giữa chừng.

---

## 🧪 4. Quy Tắc Viết Unit Test

* Sử dụng cấu trúc **AAA (Arrange - Act - Assert)** để viết test rõ ràng:
  * **Arrange**: Thiết lập môi trường, chuẩn bị dữ liệu giả lập (Mock).
  * **Act**: Gọi phương thức cần kiểm thử.
  * **Assert**: Kiểm tra kết quả đầu ra có đúng kỳ vọng hay không.
* **Mocking**: Sử dụng thư viện Mocking (như `Moq` hoặc `NSubstitute`) để cô lập phần logic nghiệp vụ của Application khỏi Database thực tế của Infrastructure.
* **Tên hàm Test**: Đặt tên theo mẫu: `TênPhươngThức_KịchBảnKiểmThử_KếtQuảKỳVọng`.
  * Ví dụ: `Register_WithDuplicateEmail_ShouldThrowException`.
