import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Ticket, Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../stores/authStore';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);

  // Lấy trang trước đó người dùng bị chặn bởi ProtectedRoute, mặc định là trang chủ
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Vui lòng nhập đầy đủ Email và Mật khẩu!');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.login({ email: email.trim(), password });
      login(response);
      toast.success(`Chào mừng ${response.name || 'bạn'} quay trở lại!`);
      navigate(from, { replace: true });
    } catch {
      // Lỗi chi tiết (400, 401, 500) đã được axiosClient Response Interceptor bắn toast tự động
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credential: string) => {
    setIsGoogleSubmitting(true);
    try {
      const response = await authApi.googleLogin(credential);
      login(response);
      toast.success(`Đăng nhập Google thành công! Chào mừng ${response.name}.`);
      navigate(from, { replace: true });
    } catch {
      // Lỗi đã được axiosClient xử lý và hiển thị toast
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F7F7F7]">
      <div className="max-w-md w-full bg-white rounded-lg border border-[#E4E4E7] p-8 shadow-none">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-10 h-10 rounded-md bg-[#2DC275] flex items-center justify-center text-black mx-auto mb-3 font-bold">
            <Ticket className="w-5 h-5" />
          </div>
          <h2 className="text-2xl font-bold text-[#000000] tracking-tight">Đăng nhập tài khoản</h2>
          <p className="text-xs text-[#71717A] mt-1">
            Chào mừng bạn quay lại hệ thống đặt vé FlashTicket
          </p>
        </div>

        {/* 1. Nút Đăng nhập bằng Google */}
        <div className="mb-5">
          <GoogleSignInButton
            onSuccess={handleGoogleSuccess}
            isLoading={isGoogleSubmitting}
            text="Đăng nhập với Google"
          />
        </div>

        {/* Phân cách Hoặc */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E4E4E7]" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2.5 text-[#71717A] font-semibold text-[11px]">
              Hoặc dùng Email mật khẩu
            </span>
          </div>
        </div>

        {/* 2. Form Email / Mật khẩu */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
              Địa chỉ Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider">
                Mật khẩu
              </label>
              <Link to="/forgot-password" className="text-xs text-[#71717A] hover:text-[#000000] hover:underline">
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isGoogleSubmitting}
            className="w-full mt-2 py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <>
                <span>Đăng nhập ngay</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center mt-6 pt-6 border-t border-[#E4E4E7]">
          <p className="text-xs text-[#71717A]">
            Chưa có tài khoản FlashTicket?{' '}
            <Link to="/register" className="text-[#000000] font-bold hover:underline">
              Đăng ký ngay
            </Link>
          </p>
          <div className="mt-4">
            <Link to="/" className="text-xs text-[#71717A] hover:text-[#000000]">
              ← Quay lại trang chủ
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
