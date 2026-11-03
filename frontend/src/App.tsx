import React, { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { AppRoutes } from './routes/AppRoutes';
import { useAuthStore } from './features/auth/stores/authStore';

const AppContent: React.FC = () => {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    // Tự động kiểm tra và phục hồi phiên làm việc từ localStorage khi load ứng dụng
    initializeAuth();
  }, [initializeAuth]);

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#F4F4F5] text-[#18181B] font-sans antialiased">
        <AppRoutes />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F7] text-[#18181B] font-sans antialiased">
      <Navbar />
      <main className="flex-1">
        <AppRoutes />
      </main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      {/* Toast Notification Container theo chuẩn màu sắc tối giản */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#18181B',
            color: '#FFFFFF',
            border: '1px solid #27272A',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 500,
            padding: '10px 16px',
          },
          success: {
            iconTheme: {
              primary: '#2DC275',
              secondary: '#000000',
            },
          },
          error: {
            iconTheme: {
              primary: '#DC2626',
              secondary: '#FFFFFF',
            },
          },
        }}
      />
      <AppContent />
    </BrowserRouter>
  );
};

export default App;
