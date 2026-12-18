import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#000000] text-white border-t border-[#27272A] mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Cột 1: Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-[#2DC275] flex items-center justify-center text-black font-bold">
                <Ticket className="w-4 h-4" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Flash<span className="text-[#2DC275]">Ticket</span>
              </span>
            </div>
            <p className="text-sm text-[#71717A] leading-relaxed">
              Nền tảng săn vé sự kiện và giải trí tốc độ cao hàng đầu Việt Nam. Tối ưu hóa trải nghiệm giữ chỗ và thanh toán an toàn.
            </p>
          </div>

          {/* Cột 2: Dành cho Khách hàng & Dành cho Ban Tổ chức */}
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
                Dành cho Khách hàng
              </h4>
              <ul className="space-y-2.5 text-sm text-[#71717A]">
                <li>
                  <Link
                    to="/policies/customer-terms-of-use"
                    className="hover:text-[#2DC275] transition-colors"
                  >
                    Điều khoản sử dụng cho khách hàng
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
                Dành cho Ban Tổ chức
              </h4>
              <ul className="space-y-2.5 text-sm text-[#71717A]">
                <li>
                  <Link
                    to="/policies/organizer-terms-of-use"
                    className="hover:text-[#2DC275] transition-colors"
                  >
                    Điều khoản sử dụng cho ban tổ chức
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Cột 3: Về công ty chúng tôi */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
              Về công ty chúng tôi
            </h4>
            <ul className="space-y-2.5 text-sm text-[#71717A]">
              <li>
                <Link
                  to="/policies/operational-regulations"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Quy chế hoạt động
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/information-privacy-policy"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Chính sách bảo mật thông tin
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/dispute-settlement-policy"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Cơ chế giải quyết tranh chấp/ khiếu nại
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/payment-privacy-policy"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Chính sách bảo mật thanh toán
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/return-and-inspection-policy"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Chính sách đổi trả và kiểm hàng
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/shipping-and-delivery-conditions"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Điều kiện vận chuyển và giao nhận
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/payment-methods"
                  className="hover:text-[#2DC275] transition-colors"
                >
                  Phương thức thanh toán
                </Link>
              </li>
            </ul>
          </div>

          {/* Cột 4: Hỗ trợ khách hàng */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
              Hỗ trợ khách hàng
            </h4>
            <p className="text-sm text-[#71717A] mb-2">
              Hotline: <span className="text-white font-medium">1900 1234 (8:30 - 18:00)</span>
            </p>
            <p className="text-sm text-[#71717A] mb-4">
              Email: <span className="text-white font-medium">support@flashticket.vn</span>
            </p>
            <div className="inline-block px-3 py-1.5 rounded-md bg-[#27272A] text-xs font-semibold text-[#2DC275]">
              Hệ thống vé trực tuyến 24/7
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#27272A] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
          <p>© {new Date().getFullYear()} FlashTicket Corp. Bảo lưu mọi quyền.</p>
          <div className="flex items-center gap-6">
            <Link
              to="/policies/information-privacy-policy"
              className="hover:text-white transition-colors"
            >
              Chính sách bảo mật thông tin
            </Link>
            <Link
              to="/policies/operational-regulations"
              className="hover:text-white transition-colors"
            >
              Quy chế hoạt động
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
