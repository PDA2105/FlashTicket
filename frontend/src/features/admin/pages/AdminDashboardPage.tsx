import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Calendar,
  Ticket,
  DollarSign,
  Plus,
  ArrowRight,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { FinanceReportResponse } from '../types/admin.types';
import { formatCurrency, formatEventDate } from '../../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const [report, setReport] = useState<FinanceReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    adminApi
      .getFinanceReport(0.05)
      .then((data) => setReport(data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-[#18181B] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md border border-[#27272A]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-[#2DC275] text-[#000000] mb-3">
            <ShieldCheck className="w-3.5 h-3.5" /> Bảng Điều Khiển Quản Trị Viên
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Trung Tâm Điều Hành FlashTicket
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-1.5 max-w-xl leading-relaxed">
            Quản lý toàn bộ danh mục sự kiện, kiểm soát số lượng tồn kho từng hạng vé và theo dõi doanh thu thực nhận thời gian thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/admin/events"
            className="px-4 py-2.5 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Sự Kiện Mới</span>
          </Link>
          <Link
            to="/admin/finance"
            className="px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#27272A] hover:bg-[#3F3F46] transition-colors flex items-center gap-1.5"
          >
            <DollarSign className="w-4 h-4 text-[#2DC275]" />
            <span>Xem Báo Cáo Doanh Thu</span>
          </Link>
        </div>
      </div>

      {/* 3 Thẻ Tóm tắt nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Tổng Doanh Thu</span>
            <div className="w-8 h-8 rounded-lg bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[#000000] tracking-tight block mt-2">
            {formatCurrency(report?.totalGrossRevenue || 0)}
          </span>
          <Link
            to="/admin/finance"
            className="text-xs font-bold text-[#2DC275] hover:underline inline-flex items-center gap-1 mt-2"
          >
            Chi tiết chiết khấu & thực nhận <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Tổng Vé Đã Bán</span>
            <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] text-[#18181B] flex items-center justify-center">
              <Ticket className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[#000000] tracking-tight block mt-2">
            {(report?.totalTicketsSold || 0).toLocaleString('vi-VN')} vé
          </span>
          <span className="text-xs text-[#71717A] block mt-2">
            Từ {report?.totalEventsCount || 0} sự kiện đang hoạt động
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#E4E4E7] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#71717A]">
            <span className="text-xs font-bold uppercase tracking-wider">Sự Kiện Đang Quản Trị</span>
            <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-[#000000] tracking-tight block mt-2">
            {report?.totalEventsCount || 0} chương trình
          </span>
          <Link
            to="/admin/events"
            className="text-xs font-bold text-[#18181B] hover:text-[#2DC275] inline-flex items-center gap-1 mt-2"
          >
            Quản lý kho vé sự kiện <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Danh sách các sự kiện hàng đầu */}
      <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#F4F4F5] flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#000000] flex items-center gap-2">
            <Building className="w-4 h-4 text-[#2DC275]" />
            Tổng Quan Các Sự Kiện Gần Đây
          </h2>
          <Link
            to="/admin/events"
            className="text-xs font-bold text-[#2DC275] hover:text-[#26AD67] flex items-center gap-1"
          >
            Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#F4F4F5]">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-[#71717A]">Đang tải dữ liệu tổng quan...</div>
          ) : !report || report.events.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#71717A]">Chưa có sự kiện nào được tạo.</div>
          ) : (
            report.events.slice(0, 5).map((ev) => (
              <div
                key={ev.eventId}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors"
              >
                <div>
                  <h3 className="font-bold text-sm text-[#000000]">{ev.eventTitle}</h3>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    {ev.location} • {formatEventDate(ev.startTime)}
                  </p>
                </div>

                <div className="flex items-center gap-6 self-end sm:self-center">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-[#71717A] block leading-none">
                      Đã bán
                    </span>
                    <span className="text-xs font-bold text-[#000000] mt-0.5 block">
                      {ev.soldTickets} / {ev.totalTickets} vé ({ev.occupancyRate}%)
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-[#71717A] block leading-none">
                      Doanh thu
                    </span>
                    <span className="text-sm font-extrabold text-[#2DC275] mt-0.5 block">
                      {formatCurrency(ev.grossRevenue)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

