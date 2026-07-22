# Hướng Dẫn Thiết Kế API (API Design Guidelines)

Tài liệu này quy chuẩn hóa cách thiết kế và phát triển RESTful API trong dự án **FlashTicket** để đảm bảo tính nhất quán, dễ đọc và dễ tích hợp cho các Client (Frontend / Mobile).

---

## 🌐 1. Nguyên Tắc Thiết Kế RESTful API

### 1.1 Quy tắc đặt tên Endpoint (Route)
* **Sử dụng danh từ số nhiều**: Tên tài nguyên (Resources) trong API phải là danh từ số nhiều và viết thường (kebab-case).
  * ĐÚNG: `/api/events`, `/api/tickets`
  * SAI: `/api/create-event`, `/api/getTicket`
* **Cấu trúc phân cấp tài nguyên quan hệ**:
  * Để lấy danh sách vé của một sự kiện cụ thể: `GET /api/events/{eventId}/tickets`
  * Để tạo vé cho sự kiện cụ thể: `POST /api/events/{eventId}/tickets`

### 1.2 Sử dụng HTTP Methods đúng mục đích
* **`GET`**: Lấy thông tin tài nguyên. Không được phép thay đổi dữ liệu trong DB khi gọi GET.
* **`POST`**: Tạo mới tài nguyên.
* **`PUT`**: Cập nhật toàn bộ tài nguyên (ghi đè toàn bộ các trường).
* **`PATCH`**: Cập nhật một phần tài nguyên (chỉ thay đổi những trường được gửi lên).
* **`DELETE`**: Xóa tài nguyên (hoặc chuyển trạng thái xóa mềm - Soft Delete).

---

## 📊 2. Quy Chuẩn Định Dạng Dữ Liệu Trả Về (JSON Response)

Mọi API phải trả về dữ liệu JSON có cấu trúc thống nhất.

### 2.1 Định dạng thành công (Success Response - 200 OK, 201 Created)
Khi API chạy thành công, trả về trực tiếp dữ liệu hoặc bọc trong một cấu trúc chuẩn:
```json
{
  "message": "Thao tác thành công!",
  "data": {
    "id": "f58625f2-6768-44da-aaa2-98d46a745243",
    "title": "Sơn Tùng M-TP Concert"
  }
}
```

### 2.2 Định dạng lỗi hệ thống & Nghiệp vụ (Error Response)
Sử dụng chung cấu trúc lỗi được xử lý qua `ExceptionHandlingMiddleware`:
```json
{
  "statusCode": 400,
  "message": "Thông báo lỗi chi tiết cho client dễ đọc.",
  "errors": null,
  "timestamp": "2026-07-22T15:20:00Z",
  "detailedMessage": "Stack trace chỉ hiển thị ở môi trường Development..."
}
```

### 2.3 Định dạng lỗi Validation (400 Bad Request)
Khi FluentValidation phát hiện dữ liệu rác, lỗi trả về dạng:
```json
{
  "statusCode": 400,
  "message": "Dữ liệu đầu vào không hợp lệ.",
  "errors": {
    "Email": ["Email không đúng định dạng."],
    "Password": ["Mật khẩu phải dài tối thiểu 6 ký tự."]
  },
  "timestamp": "2026-07-22T15:20:00Z",
  "detailedMessage": null
}
```

---

## 🔑 3. HTTP Status Codes chuẩn hóa

Sử dụng chính xác các mã lỗi HTTP để Client xử lý logic hiển thị:

* **`200 OK`**: Yêu cầu thành công (thường dùng cho GET, PUT, PATCH).
* **`201 Created`**: Tạo mới thành công (thường dùng cho POST).
* **`400 BadRequest`**: Dữ liệu gửi lên sai định dạng hoặc vi phạm ràng buộc nghiệp vụ.
* **`401 Unauthorized`**: Chưa đăng nhập hoặc token xác thực bị hết hạn/không hợp lệ.
* **`403 Forbidden`**: Đã đăng nhập nhưng không có quyền truy cập vào endpoint này (Sai Role).
* **`404 NotFound`**: Không tìm thấy tài nguyên yêu cầu (Ví dụ: ID sự kiện không tồn tại).
* **`500 InternalServerError`**: Lỗi hệ thống ngoài ý muốn ở phía Server.

---

## 🔒 4. Xác Thực Và Phân Quyền (Security)

* **JWT Header**: Client phải truyền token trong Header: `Authorization: Bearer <token>`.
* **Phân quyền phân cấp**:
  * Các API thay đổi dữ liệu (POST, PUT, DELETE) phải được chặn bằng `[Authorize(Roles = "Admin")]`.
  * Các API lấy dữ liệu công khai (GET) không cần gán [Authorize] hoặc gán `[AllowAnonymous]`.
