import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FileText, Home } from 'lucide-react';

interface PolicyMeta {
  title: string;
  category: string;
}

const POLICY_MAP: Record<string, PolicyMeta> = {
  'customer-terms-of-use': {
    title: 'Điều khoản sử dụng cho khách hàng',
    category: 'Dành cho Khách hàng',
  },
  'organizer-terms-of-use': {
    title: 'Điều khoản sử dụng cho ban tổ chức',
    category: 'Dành cho Ban Tổ chức',
  },
  'operational-regulations': {
    title: 'Quy chế hoạt động',
    category: 'Về công ty chúng tôi',
  },
  'information-privacy-policy': {
    title: 'Chính sách bảo mật thông tin',
    category: 'Về công ty chúng tôi',
  },
  'dispute-settlement-policy': {
    title: 'Cơ chế giải quyết tranh chấp/ khiếu nại',
    category: 'Về công ty chúng tôi',
  },
  'payment-privacy-policy': {
    title: 'Chính sách bảo mật thanh toán',
    category: 'Về công ty chúng tôi',
  },
  'return-and-inspection-policy': {
    title: 'Chính sách đổi trả và kiểm hàng',
    category: 'Về công ty chúng tôi',
  },
  'shipping-and-delivery-conditions': {
    title: 'Điều kiện vận chuyển và giao nhận',
    category: 'Về công ty chúng tôi',
  },
  'payment-methods': {
    title: 'Phương thức thanh toán',
    category: 'Về công ty chúng tôi',
  },
};

export const PolicyPlaceholderPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const policy: PolicyMeta = (slug && POLICY_MAP[slug]) || {
    title: 'Chính sách & Quy định',
    category: 'FlashTicket',
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F7F7F7]">
      <div className="max-w-lg w-full bg-white rounded-lg border border-[#E4E4E7] p-8 text-center shadow-none">
        <div className="w-12 h-12 rounded-lg bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center mx-auto mb-4">
          <FileText className="w-6 h-6" />
        </div>

        <span className="inline-block px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-[#F4F4F5] text-[#71717A] mb-3">
          {policy.category}
        </span>

        <h1 className="text-2xl font-extrabold text-[#000000] tracking-tight">
          {policy.title}
        </h1>

        <p className="text-sm text-[#71717A] mt-3 leading-relaxed">
          Quy định sẽ được cập nhật sau. Chúng tôi đang hoàn thiện nội dung chi tiết cho mục này để mang lại trải nghiệm minh bạch và an toàn nhất trên FlashTicket.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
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
