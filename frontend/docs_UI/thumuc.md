# Cấu Trúc Thư Mục Dự Án FlashTicket (Frontend Client)

Dự án **FlashTicket Client** được xây dựng bằng **ReactJS, Vite, TypeScript và Tailwind CSS**, áp dụng mô hình kiến trúc **Feature-based Architecture (Kiến trúc hướng tính năng)**. Mô hình này giúp chia nhỏ ứng dụng thành các module nghiệp vụ độc lập, giúp mã nguồn dễ bảo trì, dễ mở rộng và hạn chế tối đa việc phân mảnh code khi dự án phát triển quy mô lớn.

---

## 🗺️ Sơ Đồ Cấu Trúc Thư Mục (Directory Tree)

```text
frontend/
├── docs_UI/                  # Tài liệu kiến trúc giao diện & báo cáo công nghệ Frontend
│   ├── cong_nghe.md          # Báo cáo Bản đồ Công nghệ & Tối ưu hóa UI/UX
│   └── thumuc.md             # Hướng dẫn chi tiết Cấu trúc Thư mục Frontend
│
├── public/                   # Tài nguyên tĩnh phục vụ trực tiếp (favicon, manifest...)
│
├── src/                      # MÃ NGUỒN CHÍNH CỦA CLIENT
│   ├── api/                  # Hạ tầng kết nối mạng tập trung
│   │   └── axiosClient.ts    # Cấu hình Axios Instance & Request/Response Interceptors
│   │
│   ├── assets/               # Hình ảnh, icons SVG, phông chữ tĩnh nội bộ
│   │
│   ├── components/           # Các UI Components dùng chung (Shared/Common Components)
│   │   ├── common/           # Nút bấm, Modal, ô Input, Loading Spinner, Badges, Alert...
│   │   └── layout/           # Bố cục trang chung: Navbar, Footer, Sidebar...
│   │
│   ├── config/               # Cấu hình hệ thống & biến môi trường
│   │   └── env.ts            # Đọc tập trung import.meta.env (VITE_API_BASE_URL)
│   │
│   ├── features/             # CỐT LÕI KIẾN TRÚC: MODULES NGHIỆP VỤ (Feature-based)
│   │   ├── auth/             # Module Xác thực & Phân quyền (Authentication)
│   │   │   ├── api/          # authApi.ts (login, register, logout, getProfile)
│   │   │   ├── components/   # LoginForm.tsx, RegisterForm.tsx, ProtectedRoute.tsx
│   │   │   ├── pages/        # LoginPage.tsx, RegisterPage.tsx
│   │   │   └── types/        # auth.types.ts (LoginRequest, AuthResponse, UserProfile)
│   │   │
│   │   ├── events/           # Module Sự kiện săn vé (Events Discovery)
│   │   │   ├── api/          # eventApi.ts (getEvents, getEventById, createEvent)
│   │   │   ├── components/   # EventCard.tsx, EventFilter.tsx, EventList.tsx
│   │   │   ├── pages/        # HomePage.tsx, EventDetailPage.tsx
│   │   │   └── types/        # event.types.ts (EventSummaryDto, EventDetailDto)
│   │   │
│   │   └── orders/           # Module Giỏ hàng & Đặt vé (Ticketing & Checkout)
│   │       ├── api/          # orderApi.ts (createOrder, getMyOrders, cancelOrder)
│   │       ├── components/   # TicketSelector.tsx, OrderSummary.tsx, OrderCountdown.tsx
│   │       ├── pages/        # CheckoutPage.tsx, MyOrdersPage.tsx
│   │       └── types/        # order.types.ts (CreateOrderRequest, OrderResponse)
│   │
│   ├── routes/               # Quản lý định tuyến tập trung
│   │   └── AppRoutes.tsx     # Danh sách Route, phân quyền Guest / Customer / Admin
│   │
│   ├── types/                # Types/Interfaces dùng chung toàn hệ thống
│   │   └── api.ts            # ApiResponse<T>, PagedResult<T>, ApiErrorResponse
│   │
│   ├── App.tsx               # Root Component khởi tạo Router, Contexts & Toaster
│   ├── index.css             # Tailwind CSS Base, Utilities & Font Styling
│   └── main.tsx              # Điểm khởi chạy (Entry Point) của React DOM
│
├── .env                      # Biến môi trường cục bộ (VITE_API_BASE_URL)
├── .env.example              # File mẫu biến môi trường chia sẻ cho nhóm
├── package.json              # Khai báo dependencies & scripts thực thi
├── postcss.config.js         # Cấu hình PostCSS cho Tailwind
├── tailwind.config.js        # Cấu hình bảng màu Brand, Font, Content Scanning
├── tsconfig.json             # Cấu hình TypeScript compiler
└── vite.config.ts            # Cấu hình trình đóng gói Vite & Plugins
```

---

## 🔑 Giải Thích Chi Tiết Trách Nhiệm Từng Thư Mục

### 1. `src/api/` (Network Infrastructure)
* **Nhiệm vụ**: Đóng gói toàn bộ logic khởi tạo HTTP Client dùng chung.
* **Quy tắc**:
  * File [axiosClient.ts](file:///g:/fullstask_architecture/FlashTicket/frontend/src/api/axiosClient.ts) chứa duy nhất một `axios.create()` instance.
  * Tích hợp **Request Interceptor**: tự động lấy Token từ `localStorage` và đính kèm vào Header `Authorization: Bearer <token>`.
  * Tích hợp **Response Interceptor**: tự động bóc tách dữ liệu (`response.data`) và bắt lỗi tập trung (`400`, `401`, `403`, `404`, `500`) để hiển thị Toast thông báo.

### 2. `src/features/` (Feature Modules - Cốt lõi kiến trúc)
* **Nhiệm vụ**: Nhóm toàn bộ mã nguồn liên quan đến một miền nghiệp vụ cụ thể vào một thư mục đại diện.
* **Cấu trúc nội bộ của mỗi Feature**:
  * `api/`: Các hàm gọi API chuyên biệt cho feature đó thông qua `axiosClient`. Tuyệt đối không gọi `axios` trực tiếp trong component.
  * `components/`: Các thành phần giao diện nhỏ, chuyên dụng chỉ phục vụ riêng cho feature đó (ví dụ: `EventCard` chỉ thuộc về `events`).
  * `pages/`: Các màn hình hoàn chỉnh tương ứng với các route (ví dụ: `HomePage`, `LoginPage`).
  * `types/`: Khai báo TypeScript DTOs, interfaces đầu vào/đầu ra của feature đó.

### 3. `src/components/` (Shared Components)
* **Nhiệm vụ**: Chứa các component giao diện thuần túy (Dumb / Presentational Components) có thể tái sử dụng ở bất kỳ đâu trong ứng dụng.
* **Phân cấp**:
  * `common/`: Nút bấm (`Button`), ô nhập liệu (`Input`), hộp thoại (`Modal`), vòng xoay tải (`Spinner`).
  * `layout/`: Khung viền ứng dụng như thanh điều hướng (`Navbar`), chân trang (`Footer`).

### 4. `src/config/` (Configuration & Environment)
* **Nhiệm vụ**: Đọc và kiểm tra tính hợp lệ của các biến môi trường từ Vite (`import.meta.env`).
* **Lợi ích**: Tránh việc gọi `import.meta.env.VITE_***` rải rác khắp nơi; gom về một đối tượng `ENV` duy nhất để hỗ trợ kiểm tra kiểu và fallback URL an toàn.

### 5. `src/types/` (Global Types)
* **Nhiệm vụ**: Định nghĩa các kiểu dữ liệu dùng chung toàn hệ thống, khớp 100% với chuẩn phản hồi từ Backend ASP.NET Core:
  * `ApiResponse<T>`: Định dạng trả về thành công `{ message, data }`.
  * `PagedResult<T>`: Định dạng phân trang `{ items, pageIndex, pageSize, totalCount, totalPages }`.
  * `ApiErrorResponse`: Cấu trúc lỗi chuẩn hóa `{ statusCode, message, errors, timestamp }`.

---

## 🏷️ Quy Chuẩn Đặt Tên (Naming Conventions)

| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| **Component File** | PascalCase (`.tsx`) | `Navbar.tsx`, `EventCard.tsx`, `LoginPage.tsx` |
| **API Service / Utilities** | camelCase (`.ts`) | `axiosClient.ts`, `eventApi.ts`, `authApi.ts` |
| **Type / DTO File** | kebab-case hoặc camelCase | `api.ts`, `event.types.ts`, `auth.types.ts` |
| **Thư mục Feature** | kebab-case / danh từ số nhiều | `auth/`, `events/`, `orders/` |
| **Custom Hooks** | camelCase bắt đầu bằng `use` | `useAuth.ts`, `useDebounce.ts` |
| **CSS Classes** | Kebab-case qua Tailwind CSS | `flex items-center justify-between p-4` |

---

## 🔒 Quy Tắc Phụ Thuộc & Biên Giới Module (Module Boundaries)

1. **Giao tiếp liên Feature**: Nếu Feature A cần dữ liệu từ Feature B, hãy giao tiếp thông qua Route URL (tham số `id`), Global State hoặc gọi API dùng chung. Tránh việc Feature A import trực tiếp internal component của Feature B.
2. **Không gọi API trực tiếp trong Component UI**: Toàn bộ thao tác gọi mạng phải thông qua hàm được định nghĩa trong `features/<name>/api/<name>Api.ts`.
3. **DTOs bất biến**: Dữ liệu nhận từ API phải được định nghĩa bằng TypeScript `interface` hoặc `type` rõ ràng, không sử dụng kiểu `any`.
