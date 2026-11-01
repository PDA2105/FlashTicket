import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, Lock, Mail, User as UserIcon, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../stores/authStore';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PasswordStrengthMeter, evaluatePassword } from '../components/PasswordStrengthMeter';

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const passwordEvaluation = evaluatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      toast.error('Vui lòng điền đầy đủ các thông tin!');
      return;
    }

    if (!passwordEvaluation.isStrong) {
      toast.error('Vui lòng đáp ứng đầy đủ các tiêu chuẩn bảo mật mật khẩu trước khi tiếp tục!');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Xác nhận mật khẩu không trùng khớp!');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      toast.success(response?.message || 'Đăng ký tài khoản thành công! Vui lòng đăng nhập.');
      navigate('/login');
    } catch {
      // Lỗi chi tiết (400, trùng email...) đã được axiosClient xử lý an toàn
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credential: string) => {
    setIsGoogleSubmitting(true);
    try {
      const response = await authApi.googleLogin(credential);
      login(response);
      toast.success(`Đăng ký / Đăng nhập Google thành công! Chào mừng ${response.name}.`);
      navigate('/', { replace: true });
    } catch {
      // Lỗi đã được axiosClient xử lý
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
          <h2 className="text-2xl font-bold text-[#000000] tracking-tight">Tạo tài khoản mới</h2>
          <p className="text-xs text-[#71717A] mt-1">
            Đăng ký để săn vé sự kiện độc quyền với tốc độ cao nhất
          </p>
        </div>

        {/* 1. Nút Đăng ký nhanh với Google */}
        <div className="mb-5">
          <GoogleSignInButton
            onSuccess={handleGoogleSuccess}
            isLoading={isGoogleSubmitting}
            text="Đăng ký với Google"
          />
        </div>

        {/* Phân cách Hoặc */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E4E4E7]" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2.5 text-[#71717A] font-semibold text-[11px]">
              Hoặc đăng ký bằng Email
            </span>
          </div>
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
              Họ và tên
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn A"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
              />
            </div>
          </div>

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
            <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
              Mật khẩu bảo mật
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự, chữ hoa, số, ký tự đặc biệt"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
              />
            </div>
            {/* Thanh đo & tiêu chuẩn mật khẩu */}
            <PasswordStrengthMeter password={password} showRules={true} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
              Xác nhận mật khẩu
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu vừa đặt"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isGoogleSubmitting || !passwordEvaluation.isStrong}
            className="w-full mt-2 py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý đăng ký...</span>
              </>
            ) : (
              <>
                <span>Hoàn tất đăng ký</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center mt-6 pt-6 border-t border-[#E4E4E7]">
          <p className="text-xs text-[#71717A]">
            Đã có tài khoản?{' '}
            <Link to="/login" className="text-[#000000] font-bold hover:underline">
              Đăng nhập ngay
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
