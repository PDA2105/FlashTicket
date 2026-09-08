# Báo cáo Kiến trúc Công nghệ & Các Giải pháp Tối ưu hóa UI/UX (FlashTicket Frontend)

Tài liệu này tổng hợp chi tiết **Bản đồ Công nghệ (Technology Stack)**, các mẫu thiết kế kiến trúc (Design Patterns), cơ chế xử lý mạng tập trung và các giải pháp tối ưu hóa hiệu năng, bảo mật đang được áp dụng trong ứng dụng **FlashTicket Client (Frontend)**.

---

## 🌐 1. Bản Đồ Công Nghệ (Technology Stack)

Ứng dụng Frontend của FlashTicket được xây dựng dựa trên hệ sinh thái hiện đại, hiệu năng cao và chuẩn hóa theo tiêu chuẩn công nghiệp:

### 1.1. Nền tảng cốt lõi (Core Platform)
* **React 19**: Thư viện giao diện người dùng hàng đầu thế giới với kiến trúc Component-based, Virtual DOM tối ưu và các hooks mạnh mẽ (`useState`, `useEffect`, `useCallback`, `useMemo`).
* **TypeScript (~5.x/6.x)**: Bổ sung hệ thống kiểu tĩnh (Static Typing) nghiêm ngặt cho JavaScript. Giúp phát hiện lỗi cú pháp và kiểu dữ liệu ngay tại thời điểm viết code, tự động gợi ý code (Intellisense) và đảm bảo các DTOs khớp 100% với Backend C#.
* **Vite (~6.x/8.x)**: Công cụ build và dev server thế hệ mới siêu nhanh. Sử dụng **Native ES Modules (ESM)** trên trình duyệt và bộ biên dịch **Rollup/esbuild**, giúp thời gian khởi động server chỉ tính bằng mili-giây và cập nhật mã tức thì nhờ **Hot Module Replacement (HMR)**.

### 1.2. Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Styling)
* **Tailwind CSS (v3.4.x)**: Framework CSS Utility-first mạnh mẽ nhất hiện nay. Tối ưu bundle size nhờ cơ chế loại bỏ class không dùng (Purge/JIT mode), giúp giao diện nhất quán, linh hoạt và không phát sinh file CSS dư thừa.
* **Lucide React**: Bộ thư viện icon SVG sắc nét, hiện đại, hỗ trợ Tree-shaking hoàn hảo (chỉ đóng gói các icon thực tế được import).
* **React Hot Toast**: Thư viện hiển thị thông báo nổi (Toast Notifications) siêu nhẹ (~5KB), hỗ trợ animation mượt mà, định dạng rõ ràng các trạng thái `success`, `error`, `loading`.

### 1.3. Tầng Giao tiếp Mạng & Định tuyến (Networking & Routing)
* **Axios (~1.x)**: Thư viện HTTP Client chuẩn mực, hỗ trợ hủy request (AbortController), timeout, tự động chuyển đổi JSON và đặc biệt là hệ thống **Interceptors Pipeline** mạnh mẽ.
* **React Router (v7.x)**: Hệ thống định tuyến Single Page Application (SPA) tiêu chuẩn, hỗ trợ nested routes, dynamic URL parameters, bảo vệ tuyến đường (`ProtectedRoute`) và điều hướng không tải lại trang.

---

## 🏗️ 2. Các Mô hình Thiết kế Kiến trúc (Design Patterns)

### 2.1. Feature-based Architecture (Kiến trúc Hướng Tính Năng)
Thay vì gom nhóm theo cấu trúc kỹ thuật (`components/`, `pages/`), mã nguồn được module hóa theo từng bài toán nghiệp vụ cụ thể:
* `features/auth`: Chuyên biệt hóa bài toán đăng nhập, đăng ký, lưu trữ token và bảo vệ phiên làm việc.
* `features/events`: Chuyên biệt hóa bài toán khám phá sự kiện, tìm kiếm, lọc theo ngày giờ và xem chi tiết loại vé.
* `features/orders`: Chuyên biệt hóa bài toán chọn số lượng vé, countdown giữ chỗ (15 phút) và thanh toán giỏ hàng.

```text
Feature Module = [API Client] + [DTO Types] + [Sub-components] + [Feature Pages]
```

### 2.2. Client-side Middleware: Axios Interceptors Pipeline
Toàn bộ yêu cầu và phản hồi HTTP giữa React Client và .NET Backend đều phải đi qua 2 trạm kiểm soát duy nhất:

```text
[HTTP Request]  ──► [Request Interceptor]  ──► Thêm Header: `Authorization: Bearer <token>`
[HTTP Response] ◄── [Response Interceptor] ◄── Bóc tách data & Bắt lỗi 400/401/403/500
```

1. **Request Interceptor**:
   - Kiểm tra `localStorage.getItem('accessToken')`.
   - Nếu tồn tại, tự động gắn vào Header: `Authorization: Bearer <token>`. Lập trình viên không cần gõ thủ công ở từng lệnh gọi API.
2. **Response Interceptor**:
   - Trả về trực tiếp `response.data` cho Caller.
   - Bắt mã lỗi `400 Bad Request`: Bóc tách dictionary `errors` từ `FluentValidation` để hiển thị lỗi chi tiết lên Toast.
   - Bắt mã lỗi `401 Unauthorized`: Xóa sạch token hết hạn, bắn toast cảnh báo và tự động điều hướng người dùng về trang `/login`.
   - Bắt mã lỗi `403 Forbidden`: Hiển thị thông báo "Bạn không có quyền thực hiện hành động này".
   - Bắt mã lỗi `500 InternalServerError`: Thông báo lỗi hệ thống thân thiện, bảo vệ trải nghiệm người dùng.

### 2.3. Container / Presentational Component Pattern
Phân định rõ ràng trách nhiệm giữa các thành phần giao diện:
* **Container Components (Pages - `HomePage`, `CheckoutPage`)**: Chịu trách nhiệm quản lý state, gọi hàm từ `apiService`, xử lý loading/error và truyền props xuống dưới.
* **Presentational Components (`EventCard`, `Navbar`, `TicketSelector`)**: Chỉ nhận props, tập trung vẽ giao diện, không chứa logic gọi API mạng trực tiếp (Pure Components).

---

## ⚡ 3. Các Phương Pháp Tối Ưu Hóa Hiệu Năng & Trải Nghiệm (UX/Performance)

### 3.1. Skeleton Loading States
Thay vì chỉ hiển thị một vòng xoay loading đơn điệu, ứng dụng sử dụng khung hình giả lập (**Skeleton Loaders**) với hiệu ứng nhấp nháy `animate-pulse` của Tailwind CSS. Điều này giúp giảm cảm giác chờ đợi của người dùng và giữ ổn định khung hình, tránh hiện tượng giật cục giao diện (Cumulative Layout Shift - CLS).

### 3.2. Đồng bộ Phân trang & Tìm kiếm với Backend
* Dữ liệu phân trang từ `PagedResult<T>` của Backend được phản ánh chính xác qua các state `pageIndex`, `pageSize`, `totalCount`, `totalPages`.
* Sử dụng kỹ thuật **Debouncing** (trì hoãn gửi request khi người dùng đang gõ phím vào ô tìm kiếm) để giảm tải 80% số lượng request dư thừa gửi về Backend.

### 3.3. Bundle Optimization & Tree Shaking
* Trình đóng gói Vite tự động quét và loại bỏ các đoạn mã thừa (Dead code elimination / Tree-shaking).
* Tách biệt các thư viện bên thứ ba (vendor chunking) giúp trình duyệt ghi nhớ cache lâu dài, tăng tốc độ tải trang lần đầu (First Contentful Paint - FCP).

---

## 🔒 4. Bảo Mật Phía Client (Frontend Security)

1. **Bảo vệ Token Xác Thực (JWT)**:
   - Lưu trữ token trong bộ nhớ an toàn.
   - Tự động thanh lọc bộ nhớ (`localStorage.removeItem`) ngay khi server phản hồi mã `401 Unauthorized` hoặc token hết hạn theo `exp` claim.
2. **Chống Tấn Công XSS (Cross-Site Scripting)**:
   - React tự động escape toàn bộ dữ liệu hiển thị trong JSX để chống chèn script độc hại.
   - Tuyệt đối không sử dụng `dangerouslySetInnerHTML` với các nội dung người dùng nhập vào.
3. **Phân Quyền Tuyến Đường (Route Guards)**:
   - Các trang quản trị hoặc giỏ hàng nhạy cảm được bao bọc bởi component `ProtectedRoute`, tự động kiểm tra trạng thái đăng nhập trước khi cho phép render.

---

## 📊 5. Bảng Đối Ứng Kiểu Dữ Liệu (DTO Mapping: C# vs TypeScript)

Để đảm bảo hai phía Backend và Frontend khớp nhau hoàn hảo, các kiểu dữ liệu được ánh xạ 1-1 như sau:

| Khái niệm nghiệp vụ | Backend Entity / DTO (C#) | Frontend Model (TypeScript) |
|---|---|---|
| **Định dạng Thành công** | `new { Message = "...", Data = result }` | `ApiResponse<T> { message: string, data: T }` |
| **Định dạng Phân trang** | `PagedResult<T>` | `PagedResult<T> { items: T[], pageIndex: number... }` |
| **Định dạng Lỗi** | `ErrorDetails` (Middlewares) | `ApiErrorResponse { statusCode, message, errors }` |
| **Tóm tắt Sự kiện** | `EventSummaryResponse` (record) | `EventSummaryDto` (interface) |
| **Chi tiết Sự kiện & Vé** | `EventResponse` & `TicketResponse` | `EventDetailDto` & `TicketDto` |
| **Kiểu ID** | `Guid` | `string` (UUID v4) |
| **Thời gian** | `DateTime` (UTC) | `string` (ISO 8601 UTC string) |
| **Giá tiền / Tiền tệ** | `decimal` | `number` |
