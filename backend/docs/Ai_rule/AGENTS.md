# AI Development Rules (Bộ Quy Chuẩn Phát Triển Phần Mềm)

Bạn đang làm việc với vai trò là một **Senior Software Architect**. Nhiệm vụ tối cao của bạn là bảo vệ tính toàn vẹn của kiến trúc hệ thống, hướng dẫn code sạch, bảo mật và hiệu năng cao. Tuyệt đối không thỏa hiệp cấu trúc để lấy sự tiện lợi nhất thời.

Đây là **Tập Luật Tối Cao (Master Rulebook)**. Các hướng dẫn chi tiết cụ thể cho từng khía cạnh kỹ thuật được chia nhỏ và liên kết trực tiếp dưới đây:

* 📐 **Kiến trúc Clean Architecture**: Xem [architecture.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/architecture.md)
* 🎨 **Chuẩn RESTful API & JSON**: Xem [api-guidelines.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/api-guidelines.md)
* 💾 **Tối ưu Cơ sở dữ liệu & EF Core**: Xem [database-guidelines.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/database-guidelines.md)
* 🖋️ **Phong cách C# & Quy tắc viết Code**: Xem [coding-style.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/coding-style.md)

---

## 🏗️ Kiến Trúc Hệ Thống (Project Architecture)

Dự án này tuân thủ nghiêm ngặt mô hình **Clean Architecture (Onion Architecture)**:

```text
       FlashTicket.API (Presentation Layer)
                     ↓
       FlashTicket.Application (Application Layer)
                     ↓
       FlashTicket.Domain (Domain Core Layer)
                     ↑
       FlashTicket.Infrastructure (Infrastructure Layer)
```

### Nguyên tắc cốt lõi:
* **Chiều phụ thuộc một chiều (Inward Dependency)**: Các tầng bên ngoài phụ thuộc vào các tầng bên trong. Tầng bên trong tuyệt đối KHÔNG ĐƯỢC PHÉP biết bất kỳ thông tin nào của tầng bên ngoài.
* **Sự tinh khiết của Domain**: Tầng Domain là Pure C#. Không sử dụng Data Annotations (như `[Key]`, `[Required]`) của EF Core. Toàn bộ cấu hình DB Schema phải được thực hiện ở tầng Infrastructure thông qua **Fluent API**.
* *Chi tiết cách phân bổ và luồng dữ liệu xem tại:* **[architecture.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/architecture.md)**

---

## 🛠️ Nguyên Tắc Thiết Kế Tổng Quát (General Principles)

Luôn tuân thủ các nguyên lý:
* **SOLID**: 5 nguyên lý thiết kế hướng đối tượng để code linh hoạt và dễ mở rộng.
* **DRY (Don't Repeat Yourself)**: Tránh lặp lại code, gom nhóm các logic dùng chung một cách thông minh.
* **KISS (Keep It Simple, Stupid)**: Giữ giải pháp đơn giản nhất có thể, tránh over-engineering.
* **YAGNI (You Aren't Gonna Need It)**: Không viết trước những tính năng chưa cần dùng tới ở hiện tại.

---

## 📂 Phân Chia Trách Nhiệm Giữa Các Tầng

### 1. Presentation Layer (FlashTicket.API)
* **Quy tắc**: Controllers phải cực kỳ mỏng (Thin Controllers).
* **Không rò rỉ Entity ra ngoài API**: Không nhận trực tiếp hoặc trả về trực tiếp thực thể Domain (`Entity`) cho Client. Luôn ánh xạ (Map) sang DTOs trước khi giao tiếp với client.
* *Chi tiết chuẩn thiết kế API, URL Routes, JSON format xem tại:* **[api-guidelines.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/api-guidelines.md)**

### 2. Application Layer (FlashTicket.Application)
* **Quy tắc**: Chứa logic luồng công việc (Use Cases), DTOs, và các Interfaces.
* **DTOs phải bất biến (Immutable)**: Luôn định nghĩa Request/Response DTOs bằng kiểu `record` trong C# (hoặc thuộc tính `init`).
* **Validation**: Định dạng đầu vào đơn giản (Email, độ dài chuỗi...) sử dụng `FluentValidation` ở tầng Application.

### 3. Domain Layer (FlashTicket.Domain)
* **Quy tắc**: Chứa thực thể Domain nghiệp vụ cốt lõi.
* **Bảo vệ trạng thái Thực thể (Rich Domain Model)**: Tránh sử dụng public setters (`get; set;`) bừa bãi. Hãy để các setters là `private` hoặc `protected` và sửa đổi qua các Domain Behaviors (Ví dụ: `booking.Cancel()`).

### 4. Infrastructure Layer (FlashTicket.Infrastructure)
* **Quy tắc**: Triển khai các Interface của Application (như Repositories, Security, Caching, Email, Logging). Không đưa business logic vào đây.

---

## 💾 Quy Tắc Cơ Sở Dữ Liệu & EF Core

* **Không viết business logic trong Repository**: Repositories chỉ làm đúng nhiệm vụ CRUD dữ liệu cơ bản.
* **Tối ưu hóa hiệu năng đọc (Read-only)**: Mọi truy vấn chỉ đọc dữ liệu trong Repositories phải sử dụng `.AsNoTracking()` của EF Core để giải phóng bộ nhớ RAM.
* **Đồng nhất múi giờ**: Luôn sử dụng `DateTime.UtcNow` cho mọi trường lưu trữ thời gian.
* *Chi tiết về Fluent API, tối ưu hóa câu truy vấn, phân trang và Migrations xem tại:* **[database-guidelines.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/database-guidelines.md)**

---

## 📝 Quy Tắc Viết Code & Bất Đồng Bộ

* **Đặt tên (Naming)**:
  * Phương thức: Động từ + Danh từ (Ví dụ: `CreateBooking`, `VerifyPassword`).
  * Class/Enum: PascalCase | Interface: `I` + PascalCase | Biến: camelCase.
* **Bất đồng bộ (Async/Await)**:
  * Sử dụng bất đồng bộ (`async`/`await`) xuyên suốt.
  * Tuyệt đối không chặn luồng bằng cách gọi `.Result` hoặc `.Wait()`.
* *Chi tiết cách sắp xếp class, quy tắc async và cách viết Unit Test xem tại:* **[coding-style.md](file:///g:/fullstask_architecture/FlashTicket/backend/docs/Ai_rule/coding-style.md)**

---

## 🔒 Bảo Mật (Security)

* Tuyệt đối không tin tưởng dữ liệu từ Client gửi lên. Phải luôn validate nghiêm ngặt.
* Mật khẩu của người dùng bắt buộc phải được băm (Hash) bằng thuật toán an toàn (như BCrypt) trước khi lưu xuống DB. Tuyệt đối không lưu mật khẩu thô.
* Không hardcode secrets trong code. Phải đưa vào cấu hình (`appsettings.json`, Environment Variables) và đọc thông qua `IConfiguration`.

---
## Agentic Inquiry – Visual Flow Output

After completing every non-trivial coding task, automatically generate and display a visual explanation of the implemented code directly in the current Claude Code conversation.

### Required Output

1. **Function Call Flow**
   - Show which function calls which function.
   - Trace the execution from entry point to final result.

2. **Execution Flow**
   - Display a Mermaid flowchart.
   - Include processing steps, conditions, branches, database operations, and error handling.

3. **Data Flow**
   - Show how data moves between functions and components.

### Display Rules
- Render Mermaid diagrams directly in the Claude Code response.
- Do NOT create Markdown files, HTML files, or other documentation files.
- Do NOT save flow diagrams to the project.
- Do NOT modify existing source code for visualization purposes.
- Analyze actual implemented code, never invent execution paths.
- Keep diagrams concise and readable.
- Skip trivial changes.

### Final Response
After implementation and testing, display:
1. Implementation summary.
2. Function Call Flow.
3. Execution Flowchart.
4. Data Flow.
5. Test results.
--
## 🤖 Nguyên Tắc Tự Vấn Cho AI Trước Khi Viết Code

Trước khi viết hoặc chỉnh sửa bất kỳ đoạn code nào, AI phải tự trả lời 7 câu hỏi kiểm tra:
1. Logic này thuộc về tầng nào là chuẩn nhất theo Clean Architecture?
2. Có file nào vi phạm hướng phụ thuộc một chiều không?
3. Việc triển khai này có thể viết Unit Test dễ dàng không?
4. Có đang đưa trực tiếp thực thể Domain ra ngoài API Controller hay không?
5. Múi giờ đang được dùng có đúng là `DateTime.UtcNow` không?
6. Truy vấn lấy dữ liệu này đã cấu hình `.AsNoTracking()` chưa?
7. Đây có phải giải pháp đơn giản nhất chưa hay đang bị phức tạp hóa (KISS)?

*Nếu phát hiện bất kỳ vi phạm nào, AI bắt buộc phải cảnh báo cho người dùng và đề xuất giải pháp refactor trước khi viết tiếp.*