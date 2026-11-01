import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F7F7F7]">
      <div className="max-w-md w-full bg-white rounded-lg border border-[#E4E4E7] p-8 text-center shadow-none">
        <div className="w-14 h-14 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#000000] tracking-tight">403 - Quyền truy cập bị từ chối</h1>
        <p className="text-sm text-[#71717A] mt-2 leading-relaxed">
          Tài khoản của bạn không có đủ thẩm quyền để truy cập vào khu vực quản trị hoặc tài nguyên này.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#18181B] bg-[#F4F4F5] hover:bg-[#E4E4E7] rounded-md transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] rounded-md transition-all active:scale-[0.98]"
          >
            <Home className="w-4 h-4" /> Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
};

