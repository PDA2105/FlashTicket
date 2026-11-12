# FlashTicket — Nền Tảng Săn Vé Sự Kiện Trực Tuyến Tốc Độ Cao

**FlashTicket** là hệ thống đặt vé sự kiện trực tuyến được xây dựng theo chuẩn **Clean Architecture (4 tầng)** ở Backend và **Feature-based Architecture** ở Frontend, đóng gói hoàn chỉnh bằng **Docker Multi-stage Build** và **Docker Compose** để sẵn sàng triển khai đồng nhất trên mọi môi trường.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

| Tầng | Công nghệ |
| :--- | :--- |
| **Backend** | `.NET 10`, `ASP.NET Core Web API`, `Entity Framework Core 10`, `SQL Server 2022` |
| **Bảo mật & Tiện ích** | `JWT Bearer Authentication`, `BCrypt.Net-Next`, `FluentValidation`, `AutoMapper`, `IMemoryCache` |
| **Background Processing** | `.NET BackgroundService` + `PeriodicTimer` (`ExpiredOrderCleanupWorker`) |
| **Frontend** | `React 19`, `TypeScript`, `Vite 8`, `Tailwind CSS`, `React Router v7`, `Zustand`, `Axios`, `SheetJS (xlsx)` |
| **Hạ tầng & DevOps** | `Docker` (Multi-stage Build), `Docker Compose`, `Nginx Alpine` (SPA Routing + Gzip + Static Cache) |

---

## 🏗️ Kiến Trúc Hệ Thống

### 1. Clean Architecture (Backend)

Tuân thủ nguyên tắc **Inward Dependency Rule** — mọi phụ thuộc đều hướng vào tầng `Domain` cốt lõi:

```text
  [ FlashTicket.API ]          (Controllers, Middlewares, DI & HTTP Pipeline)
           │
           ▼
  [ FlashTicket.Application ]  (Use Cases, Services, Immutable DTOs, Validators, Interfaces)
           │
           ▼
  [ FlashTicket.Domain ]       (Core Entities: User, Event, Ticket, Order, TicketItem, TicketResaleListing)
           ▲
           │
  [ FlashTicket.Infrastructure ] (EF Core DbContext, Repositories, UnitOfWork, JWT/BCrypt, Workers, DbSeeder)
```

### 2. Docker Compose Topology

```text
                        [ Trình duyệt Người dùng ]
                                   │
             ┌─────────────────────┴─────────────────────┐
             │ HTTP :3000                                │ HTTP :5213
             ▼                                           ▼
┌─────────────────────────┐                 ┌─────────────────────────┐
│   flashticket-frontend  │                 │   flashticket-backend   │
│   (nginx:alpine)        │ ── API calls ─► │ (.NET 10 aspnet:10.0)   │
│   Port: 80              │                 │   Port: 8080            │
│   SPA fallback routing  │                 │   + Auto-Migration      │
└─────────────────────────┘                 │   + DbSeeder & Worker   │
                                            └────────────┬────────────┘
                                                         │
                      ┌──────────────────────────────────┤
                      │ Bridge Network                   │ Named Volume
                      │ (flashticket-network)            ▼
                      │                       ┌───────────────────────┐
                      ▼                       │    backend_uploads    │
         ┌─────────────────────────┐          │ /app/wwwroot/uploads  │
         │  flashticket-sqlserver  │          └───────────────────────┘
         │  (mssql/server:2022)    │
         │  Port: 1433             │ ◄── Named Volume: sql_data
         │  Healthcheck: sqlcmd    │     (/var/opt/mssql)
         └─────────────────────────┘
```

---

## 🧠 Các Bài Toán Kỹ Thuật Đã Giải Quyết

1. **Chống Overbooking với Pessimistic Locking (`UPDLOCK, ROWLOCK`)**:
   - Khi nhiều người dùng cùng tranh mua những tấm vé cuối cùng, quá trình trừ tồn kho được bọc trong Explicit Database Transaction (`IUnitOfWork`) kết hợp khóa bi quan `WITH (UPDLOCK, ROWLOCK)` trên SQL Server, triệt tiêu hoàn toàn tình trạng bán âm vé.
2. **Background Worker Tự Động Giải Phóng Tồn Kho (`ExpiredOrderCleanupWorker`)**:
   - Sử dụng `PeriodicTimer` chạy ngầm mỗi 30 giây để quét các đơn hàng `Pending` quá hạn giữ chỗ 15 phút, tự động chuyển trạng thái sang `Expired` và hoàn trả số lượng vé về `AvailableQuantity`.
3. **Vòng Đời Vé Điện Tử, Chuyển Nhượng & Sàn Bán Lại (Ticket Resale)**:
   - Thanh toán đơn hàng (`POST /api/orders/{id}/pay`) tự động sinh `TicketItem` kèm `QrCodeToken` duy nhất.
   - Hỗ trợ chuyển nhượng vé giữa các tài khoản (tự động cấp lại mã QR mới để vô hiệu hóa mã cũ), niêm yết & mua bán lại trên sàn Resale, và Check-in chống quét trùng lặp.
4. **Dynamic Query Engine, Phân Trang & Tối Ưu Truy Vấn**:
   - Hỗ trợ tìm kiếm, lọc theo danh mục/khoảng giá, sắp xếp động và phân trang RESTful; các truy vấn chỉ đọc đều áp dụng `.AsNoTracking()`.
5. **Global Exception Handling & Validation Tập Trung**:
   - `ExceptionHandlingMiddleware` và `FluentValidation` chuẩn hóa mọi phản hồi lỗi (`400`, `401`, `403`, `404`, `500`) theo cùng một cấu trúc JSON thống nhất.
6. **Nginx SPA Routing & Multi-stage Optimization**:
   - Sử dụng `try_files $uri $uri/ /index.html;` trong `frontend/nginx.conf` để xử lý reload (`F5`) trên các route của `react-router-dom` không bị lỗi `404`.
   - Multi-stage Build giúp loại bỏ SDK và source code thô khỏi production image.

---

## 📂 Cấu Trúc Thư Mục Chính

```text
FlashTicket/
├── backend/
│   ├── FlashTicket.API/             # Controllers, Middlewares, Program.cs, appsettings
│   ├── FlashTicket.Application/     # Services, DTOs, Validators, Mappings, Interfaces
│   ├── FlashTicket.Domain/          # Domain Entities
│   ├── FlashTicket.Infrastructure/  # DbContext, Migrations, Repositories, Workers, DbSeeder
│   ├── Dockerfile                   # Multi-stage (.NET 10 SDK -> ASP.NET 10 Runtime)
│   └── .dockerignore
├── frontend/
│   ├── src/                         # Feature-based React + TypeScript + Tailwind UI
│   ├── nginx.conf                   # Nginx config (SPA fallback, gzip, cache)
│   ├── Dockerfile                   # Multi-stage (Node 20 Alpine -> Nginx Alpine)
│   └── .dockerignore
├── docker-compose.yml               # Orchestration cho sqlserver, backend, frontend
├── .env.example                     # Mẫu biến môi trường (an toàn để commit)
└── README.md
```

---

## 🚀 Hướng Dẫn Khởi Chạy Nhanh (Docker Compose)

### Yêu cầu
- Đã cài đặt **Docker Desktop** (hỗ trợ `docker compose` v2).

### Các bước chạy

1. **Tạo file `.env` từ file mẫu**:
   ```bash
   cp .env.example .env
   ```
   *(Nên cập nhật `DB_PASSWORD` và `JWT_SECRET` dài tối thiểu 32 ký tự trong `.env` trước khi chạy).*

2. **Build và khởi chạy toàn bộ cụm container**:
   ```bash
   docker compose up -d --build
   ```

3. **Kiểm tra trạng thái các container**:
   ```bash
   docker compose ps
   ```
   Đảm bảo `flashticket-sqlserver` đạt trạng thái `Up (healthy)`, còn `flashticket-backend` và `flashticket-frontend` ở trạng thái `Up`.

4. **Truy cập ứng dụng**:
   - **Frontend (Web App)**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:5213](http://localhost:5213)

### Tài khoản mẫu (khi `SEED_ENABLE_SAMPLE_DATA=true` trong `.env`)
- **Admin**: `admin@flashticket.com` / `Admin@123456`
- **Customer**: `customer@flashticket.com` / `Customer@123456`

> **Lưu ý Production**: Đặt `SEED_ENABLE_SAMPLE_DATA=false` trong `.env` và thay đổi thông tin `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` trước khi triển khai thực tế.

---

## 🔧 Các Lệnh Vận Hành Thường Dùng

```bash
# Xem log Realtime của Backend (Migrations, Data Seeder, Background Worker)
docker compose logs -f backend

# Dừng các container nhưng giữ nguyên dữ liệu Database & ảnh upload
docker compose down

# Dừng và xóa sạch toàn bộ dữ liệu Volume (Reset Database về trắng)
docker compose down -v
```
