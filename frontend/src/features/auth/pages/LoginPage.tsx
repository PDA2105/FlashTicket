import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Lock, Mail, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Vui lòng nhập đầy đủ Email và Mật khẩu!');
      return;
    }

    setIsSubmitting(true);
    // Giả lập xử lý - chuẩn bị kết nối authApi trong Buổi 16
    setTimeout(() => {
      setIsSubmitting(false);
      toast.success('Hạ tầng form xác thực đã sẵn sàng cho Buổi 16 (JWT Auth)!');
    }, 600);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F7F7F7]">
      <div className="max-w-md w-full bg-white rounded-lg border border-[#E4E4E7] p-8 shadow-none">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-10 h-10 rounded-md bg-[#2DC275] flex items-center justify-center text-black mx-auto mb-3">
            <Ticket className="w-5 h-5" />
          </div>
          <h2 className="text-2xl font-bold text-[#000000] tracking-tight">Đăng nhập tài khoản</h2>
          <p className="text-xs text-[#71717A] mt-1">
            Chào mừng bạn quay lại hệ thống FlashTicket
          </p>
        </div>

        {/* Form Inputs */}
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
              <a href="#" className="text-xs text-[#71717A] hover:text-[#000000] hover:underline">
                Quên mật khẩu?
              </a>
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
            disabled={isSubmitting}
            className="w-full mt-2 py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50"
          >
            <span>{isSubmitting ? 'Đang xử lý...' : 'Đăng nhập ngay'}</span>
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Footer Link */}
        <div className="text-center mt-6 pt-6 border-t border-[#E4E4E7]">
          <p className="text-xs text-[#71717A]">
            Chưa có tài khoản FlashTicket?{' '}
            <a href="#" className="text-[#000000] font-bold hover:underline">
              Đăng ký ngay
            </a>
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
