import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from '../features/events/pages/HomePage';
import { EventDetailPage } from '../features/events/pages/EventDetailPage';
import { MyOrdersPage } from '../features/orders/pages/MyOrdersPage';
import { OrderDetailPage } from '../features/orders/pages/OrderDetailPage';
import { MyTicketsPage } from '../features/tickets/pages/MyTicketsPage';
import { ResaleMarketPage } from '../features/resale/pages/ResaleMarketPage';
import { ResaleEventDetailPage } from '../features/resale/pages/ResaleEventDetailPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage';
import { UnauthorizedPage } from '../features/auth/pages/UnauthorizedPage';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { AdminLayout } from '../features/admin/components/AdminLayout';
import { AdminDashboardPage } from '../features/admin/pages/AdminDashboardPage';
import { AdminEventsPage } from '../features/admin/pages/AdminEventsPage';
import { AdminEventTicketsPage } from '../features/admin/pages/AdminEventTicketsPage';
import { AdminFinancePage } from '../features/admin/pages/AdminFinancePage';
import { PaymentResultPage } from '../features/payments/pages/PaymentResultPage';
import { PolicyPlaceholderPage } from '../features/policies/pages/PolicyPlaceholderPage';
import { CreditCard } from 'lucide-react';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* ======================================================== */}
      {/* 1. Tuyến đường Công khai (Public Routes)                 */}
      {/* ======================================================== */}
      <Route path="/" element={<HomePage />} />
      <Route path="/resale-tickets" element={<ResaleMarketPage />} />
      <Route path="/resale-tickets/:eventId" element={<ResaleEventDetailPage />} />
      <Route path="/resale-ticket" element={<Navigate to="/resale-tickets" replace />} />
      <Route path="/resale-ticket/:eventId" element={<ResaleEventDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/events/:id" element={<EventDetailPage />} />
      <Route path="/payment-result" element={<PaymentResultPage />} />
      <Route path="/policies" element={<PolicyPlaceholderPage />} />
      <Route path="/policies/:slug" element={<PolicyPlaceholderPage />} />

      {/* ======================================================== */}
      {/* 2. Tuyến đường Khách hàng & Quản trị (Customer & Admin)  */}
      {/* ======================================================== */}
      <Route element={<ProtectedRoute allowedRoles={['Customer', 'Admin']} />}>
        <Route path="/my-orders" element={<MyOrdersPage />} />
        <Route path="/my-tickets" element={<MyTicketsPage />} />
        <Route path="/orders/:orderId" element={<OrderDetailPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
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
      {/* 3. Tuyến đường Đặc quyền Quản trị (Admin Portal)         */}
      {/* ======================================================== */}
      <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="events" element={<AdminEventsPage />} />
          <Route path="events/:eventId/tickets" element={<AdminEventTicketsPage />} />
          <Route path="finance" element={<AdminFinancePage />} />
        </Route>
      </Route>

      {/* Tuyến đường bắt lỗi 404 */}
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
};
