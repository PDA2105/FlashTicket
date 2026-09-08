import React from 'react';
import { Ticket } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#000000] text-white border-t border-[#27272A] mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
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

          {/* Cột 1 */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Về FlashTicket</h4>
            <ul className="space-y-2.5 text-sm text-[#71717A]">
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Giới thiệu</a></li>
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Liên hệ ban tổ chức</a></li>
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Tuyển dụng</a></li>
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Tin tức</a></li>
            </ul>
          </div>

          {/* Cột 2 */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Dành cho Khách hàng</h4>
            <ul className="space-y-2.5 text-sm text-[#71717A]">
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Hướng dẫn mua vé</a></li>
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Chính sách đổi trả & hoàn tiền</a></li>
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Câu hỏi thường gặp (FAQ)</a></li>
              <li><a href="#" className="hover:text-[#2DC275] transition-colors">Điều khoản dịch vụ</a></li>
            </ul>
          </div>

          {/* Cột 3 */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Hỗ trợ khách hàng</h4>
            <p className="text-sm text-[#71717A] mb-2">Hotline: <span className="text-white font-medium">1900 1234 (8:30 - 18:00)</span></p>
            <p className="text-sm text-[#71717A] mb-4">Email: <span className="text-white font-medium">support@flashticket.vn</span></p>
            <div className="inline-block px-3 py-1.5 rounded-md bg-[#27272A] text-xs font-semibold text-[#2DC275]">
              Hệ thống vé trực tuyến 24/7
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#27272A] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
          <p>© {new Date().getFullYear()} FlashTicket Corp. Bảo lưu mọi quyền.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-white transition-colors">Bảo mật thông tin</a>
            <a href="#" className="hover:text-white transition-colors">Quy chế hoạt động</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
