import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { HomePage } from '../features/events/pages/HomePage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage';
import { UnauthorizedPage } from '../features/auth/pages/UnauthorizedPage';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { PackageCheck, CreditCard, Shield, ArrowLeft, Ticket } from 'lucide-react';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* ======================================================== */}
      {/* 1. Tuyến đường Công khai (Public Routes)                 */}
      {/* ======================================================== */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route
        path="/events/:id"
        element={
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-white rounded-lg border border-[#E4E4E7] p-8 max-w-2xl mx-auto text-center">
              <div className="w-12 h-12 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto mb-4">
                <Ticket className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-[#000000]">Chi tiết Sự kiện & Chọn vé</h1>
              <p className="text-xs text-[#71717A] mt-2 leading-relaxed">
                Màn hình chi tiết sự kiện, sơ đồ ghế và chọn hạng vé (Sẽ hoàn thiện chi tiết ở Buổi 18).
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách sự kiện
                </Link>
              </div>
            </div>
          </div>
        }
      />

      {/* ======================================================== */}
      {/* 2. Tuyến đường Khách hàng & Quản trị (Customer & Admin)  */}
      {/* ======================================================== */}
      <Route element={<ProtectedRoute allowedRoles={['Customer', 'Admin']} />}>
        <Route
          path="/my-orders"
          element={
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="bg-white rounded-lg border border-[#E4E4E7] p-8 max-w-2xl mx-auto text-center">
                <div className="w-12 h-12 rounded-full bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto mb-4">
                  <PackageCheck className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-extrabold text-[#000000]">Lịch sử Vé & Đơn hàng của tôi</h1>
                <p className="text-xs text-[#71717A] mt-2 leading-relaxed">
                  Trang danh sách vé điện tử đã mua và mã QR điểm danh (Sẽ hoàn thiện chi tiết ở Buổi 18).
                </p>
                <div className="mt-6">
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Tiếp tục khám phá sự kiện
                  </Link>
                </div>
              </div>
            </div>
          }
        />
        <Route
          path="/checkout/:id"
          element={
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="bg-white rounded-lg border border-[#E4E4E7] p-8 max-w-2xl mx-auto text-center">
                <div className="w-12 h-12 rounded-full bg-[#F4F4F5] text-[#18181B] flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-extrabold text-[#000000]">Thanh toán vé sự kiện</h1>
                <p className="text-xs text-[#71717A] mt-2">
                  Khu vực thanh toán an toàn với kiểm soát đồng thời (Concurrency Control).
                </p>
              </div>
            </div>
          }
        />
      </Route>

      {/* ======================================================== */}
      {/* 3. Tuyến đường Đặc quyền (Admin Only)                   */}
      {/* ======================================================== */}
      <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
        <Route
          path="/admin/dashboard"
          element={
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="bg-white rounded-lg border border-[#FCA5A5] p-8 max-w-2xl mx-auto text-center">
                <div className="w-12 h-12 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-extrabold text-[#000000]">Khu vực Quản trị Admin Dashboard</h1>
                <p className="text-xs text-[#71717A] mt-2 leading-relaxed">
                  Trang quản lý sự kiện, tạo vé và giám sát doanh thu dành riêng cho Quản trị viên (Admin).
                </p>
              </div>
            </div>
          }
        />
      </Route>

      {/* Tuyến đường bắt lỗi 404 */}
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
};
