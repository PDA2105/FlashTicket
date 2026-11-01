import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/stores/authStore';

interface ProtectedRouteProps {
  allowedRoles?: string[];
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const location = useLocation();
  const { isAuthenticated, role } = useAuthStore();

  // 1. Nếu chưa đăng nhập -> chuyển hướng về /login và đính kèm location hiện tại trong state
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Nếu có yêu cầu role cụ thể và role của user không nằm trong danh sách cho phép
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = role || 'Customer';
    const hasPermission = allowedRoles.includes(userRole);

    if (!hasPermission) {
      // Điều hướng về trang báo lỗi không có thẩm quyền truy cập (403)
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // 3. Đủ điều kiện thẩm quyền -> render trang con hoặc Outlet
  return children ? <>{children}</> : <Outlet />;
};

