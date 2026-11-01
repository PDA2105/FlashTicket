import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, Lock, ShieldCheck, ArrowRight, ArrowLeft, Loader2, CheckCircle2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { PasswordStrengthMeter, evaluatePassword } from '../components/PasswordStrengthMeter';

export const ForgotPasswordPage: React.FC = () => {
  // 1: Nhập email gửi OTP | 2: Nhập mã OTP | 3: Đặt mật khẩu mới | 4: Thành công
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const navigate = useNavigate();
  const passwordEvaluation = evaluatePassword(newPassword);

  // Bộ đếm lùi Cooldown gửi lại OTP
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // BƯỚC 1: Gửi mã OTP xác thực tới Email
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!email.trim()) {
      toast.error('Vui lòng nhập địa chỉ email của bạn!');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.sendOtp({ email: email.trim() });
      toast.success(response?.message || 'Mã OTP đã được gửi đến email của bạn!');
      setCooldown(60); // Bật đếm lùi 60 giây
      setStep(2);
    } catch {
      // Lỗi (như email không tồn tại) đã được xử lý an toàn
    } finally {
      setIsSubmitting(false);
    }
  };

  // BƯỚC 2: Xác thực mã OTP 6 chữ số
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      toast.error('Vui lòng nhập mã OTP!');
      return;
    }

    if (cleanOtp.length !== 6 || !/^\d+$/.test(cleanOtp)) {
      toast.error('Mã OTP phải gồm đúng 6 chữ số!');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.verifyOtp({
        email: email.trim(),
        otp: cleanOtp,
      });
      setResetToken(response.resetToken);
      toast.success(response?.message || 'Xác thực OTP thành công!');
      setStep(3);
    } catch {
      // Lỗi (sai OTP, hết hạn) đã được hiển thị toast
    } finally {
      setIsSubmitting(false);
    }
  };

  // BƯỚC 3: Thiết lập mật khẩu mới
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword) {
      toast.error('Vui lòng nhập mật khẩu mới!');
      return;
    }

    if (!passwordEvaluation.isStrong) {
      toast.error('Mật khẩu mới chưa đạt tiêu chuẩn bảo mật. Vui lòng kiểm tra lại!');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Xác nhận mật khẩu mới không trùng khớp!');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.resetPasswordWithToken({
        email: email.trim(),
        resetToken,
        newPassword,
      });
      toast.success(response?.message || 'Đặt lại mật khẩu thành công!');
      setStep(4);
    } catch {
      // Lỗi đã được xử lý
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F7F7F7]">
      <div className="max-w-md w-full bg-white rounded-lg border border-[#E4E4E7] p-8 shadow-none">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-10 h-10 rounded-md bg-[#2DC275] flex items-center justify-center text-black mx-auto mb-3 font-bold">
            {step === 4 ? <CheckCircle2 className="w-5 h-5" /> : <KeyRound className="w-5 h-5" />}
          </div>
          <h2 className="text-2xl font-bold text-[#000000] tracking-tight">
            {step === 1 && 'Khôi phục mật khẩu'}
            {step === 2 && 'Xác thực mã OTP'}
            {step === 3 && 'Tạo mật khẩu mới'}
            {step === 4 && 'Hoàn tất khôi phục'}
          </h2>
          <p className="text-xs text-[#71717A] mt-1">
            {step === 1 && 'Nhập email tài khoản của bạn để nhận mã xác nhận OTP qua thư điện tử'}
            {step === 2 && (
              <>
                Mã xác nhận gồm 6 chữ số đã được gửi tới <strong>{email}</strong>
              </>
            )}
            {step === 3 && 'Thiết lập mật khẩu mạnh mới cho tài khoản của bạn'}
            {step === 4 && 'Mật khẩu tài khoản của bạn đã được cập nhật an toàn thành công'}
          </p>
        </div>

        {/* Thanh tiến trình các bước */}
        {step < 4 && (
          <div className="flex items-center justify-between mb-6 px-4">
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  step >= 1 ? 'bg-[#2DC275] text-black' : 'bg-zinc-200 text-zinc-500'
                }`}
              >
                1
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Email</span>
            </div>
            <div className={`flex-1 h-[2px] mx-2 ${step >= 2 ? 'bg-[#2DC275]' : 'bg-zinc-200'}`} />
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  step >= 2 ? 'bg-[#2DC275] text-black' : 'bg-zinc-200 text-zinc-500'
                }`}
              >
                2
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Mã OTP</span>
            </div>
            <div className={`flex-1 h-[2px] mx-2 ${step >= 3 ? 'bg-[#2DC275]' : 'bg-zinc-200'}`} />
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  step >= 3 ? 'bg-[#2DC275] text-black' : 'bg-zinc-200 text-zinc-500'
                }`}
              >
                3
              </span>
              <span className="text-[11px] font-medium text-zinc-600">Mật khẩu</span>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* BƯỚC 1: NHẬP EMAIL */}
        {/* ================================================================= */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
                Địa chỉ Email tài khoản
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

            <button
              type="submit"
              disabled={isSubmitting || !email.trim()}
              className="w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi mã xác nhận...</span>
                </>
              ) : (
                <>
                  <span>Gửi mã OTP xác nhận</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* ================================================================= */}
        {/* BƯỚC 2: NHẬP MÃ OTP */}
        {/* ================================================================= */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5 text-center">
                Mã xác nhận OTP (6 chữ số)
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  autoFocus
                  required
                  className="w-full text-center tracking-[8px] font-mono text-xl font-bold pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
                />
              </div>
              <p className="text-[11px] text-[#71717A] text-center mt-1.5">
                Mã có hiệu lực trong vòng 3 phút. Vui lòng kiểm tra hộp thư đến hoặc thư rác (Spam).
              </p>
            </div>

            {/* Nút gửi lại OTP */}
            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-zinc-500 hover:text-black flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Đổi email khác</span>
              </button>

              <button
                type="button"
                disabled={cooldown > 0 || isSubmitting}
                onClick={() => handleSendOtp()}
                className="text-[#2DC275] font-semibold hover:underline disabled:text-zinc-400 disabled:no-underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {cooldown > 0 ? `Gửi lại mã (${cooldown}s)` : 'Gửi lại mã OTP'}
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || otp.length !== 6}
              className="w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xác thực OTP...</span>
                </>
              ) : (
                <>
                  <span>Xác nhận mã OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* ================================================================= */}
        {/* BƯỚC 3: ĐẶT MẬT KHẨU MỚI */}
        {/* ================================================================= */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  autoFocus
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
                />
              </div>
              <PasswordStrengthMeter password={newPassword} showRules={true} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] uppercase tracking-wider mb-1.5">
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E4E4E7] rounded-md text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:border-[#2DC275] transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !passwordEvaluation.isStrong}
              className="w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang cập nhật mật khẩu...</span>
                </>
              ) : (
                <>
                  <span>Lưu mật khẩu mới</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* ================================================================= */}
        {/* BƯỚC 4: THÀNH CÔNG */}
        {/* ================================================================= */}
        {step === 4 && (
          <div className="text-center space-y-5">
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100 text-xs text-emerald-800">
              Mật khẩu mới của bạn đã có hiệu lực ngay bây giờ. Hãy đăng nhập để tiếp tục trải nghiệm săn vé tại FlashTicket!
            </div>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-2.5 px-4 rounded-md text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
            >
              <span>Đăng nhập ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Footer Link */}
        <div className="text-center mt-6 pt-6 border-t border-[#E4E4E7]">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#71717A] hover:text-[#000000] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại trang Đăng nhập</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
