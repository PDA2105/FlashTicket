import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { ENV } from '../../../config/env';

// Khai báo kiểu dữ liệu cho Google Identity Services toàn cục
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
          }) => void;
          prompt: () => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: string | number;
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onSuccess: (credential: string) => void;
  isLoading?: boolean;
  text?: 'Đăng nhập với Google' | 'Đăng ký với Google';
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSuccess,
  isLoading = false,
  text = 'Đăng nhập với Google',
}) => {
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  useEffect(() => {
    // 1. Tải script Google Identity Services nếu chưa có trong trang
    if (window.google) {
      setIsScriptLoaded(true);
      return;
    }

    const scriptId = 'google-gsi-client';
    const existingScript = document.getElementById(scriptId);

    if (!existingScript) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => setIsScriptLoaded(true);
      script.onerror = () => {
        console.warn('Không thể tải Google Identity Services SDK');
      };
      document.body.appendChild(script);
    } else {
      setIsScriptLoaded(true);
    }
  }, []);

  useEffect(() => {
    // 2. Khởi tạo Google Client khi script đã nạp xong và có Client ID
    if (isScriptLoaded && window.google && ENV.GOOGLE_CLIENT_ID) {
      try {
        window.google.accounts.id.initialize({
          client_id: ENV.GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              onSuccess(response.credential);
            }
          },
        });
      } catch (err) {
        console.error('Lỗi khởi tạo Google Identity Services:', err);
      }
    }
  }, [isScriptLoaded, onSuccess]);

  const handleGoogleClick = () => {
    // Nếu chưa cấu hình Google Client ID trong .env, kích hoạt chế độ Demo Account để thử nghiệm luồng
    if (!ENV.GOOGLE_CLIENT_ID) {
      toast(
        (t) => (
          <div className="flex flex-col gap-1.5 text-xs">
            <span className="font-bold text-[#18181B]">
              Chưa có VITE_GOOGLE_CLIENT_ID trong .env
            </span>
            <span className="text-[#71717A]">
              Hệ thống sẽ đăng nhập tự động bằng tài khoản Google Demo (demo.google.user@gmail.com) để bạn kiểm thử luồng!
            </span>
            <button
              onClick={() => {
                toast.dismiss(t.id);
                onSuccess('mock-google-id-token-dev');
              }}
              className="mt-1 py-1 px-2.5 bg-[#2DC275] text-black font-bold rounded text-center hover:bg-[#26AD67] transition-colors"
            >
              Tiếp tục với Google Demo
            </button>
          </div>
        ),
        { duration: 6000 }
      );
      return;
    }

    // Nếu đã có Client ID, mở Google Account Picker
    if (window.google?.accounts?.id) {
      try {
        window.google.accounts.id.prompt();
      } catch (err) {
        console.error('Lỗi kích hoạt Google Sign-In prompt:', err);
      }
    } else {
      toast.error('Dịch vụ đăng nhập Google đang khởi động, vui lòng thử lại sau giây lát!');
    }
  };

  return (
    <button
      type="button"
      onClick={handleGoogleClick}
      disabled={isLoading}
      className="w-full py-2.5 px-4 rounded-md border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-sm font-semibold text-[#18181B] transition-all flex items-center justify-center gap-2.5 active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-none"
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-[#71717A]" />
          <span>Đang kết nối Google...</span>
        </>
      ) : (
        <>
          {/* Logo Google Chuẩn SVG */}
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{text}</span>
        </>
      )}
    </button>
  );
};
