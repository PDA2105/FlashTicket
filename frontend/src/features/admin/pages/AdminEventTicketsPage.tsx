import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  Ticket,
  CheckCircle2,
  RefreshCw,
  Search,
  Tag,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Copy,
  Check,
  ChevronDown,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { eventApi } from '../../events/api/eventApi';
import type { EventSummaryDto } from '../../events/types/event.types';
import type {
  EventTicketOperationsResponse,
  EventTicketOperationsFilterRequest,
} from '../types/adminTicket.types';
import { Pagination } from '../../../components/common/Pagination';
import { formatCurrency, formatDateTime, toLocalDateInputValue } from '../../../utils/formatters';
import { ExportEventModal } from '../components/ExportEventModal';

export const AdminEventTicketsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();

  // All events list for quick switcher dropdown
  const [allEvents, setAllEvents] = useState<EventSummaryDto[]>([]);
  const [reportData, setReportData] = useState<EventTicketOperationsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Filters state
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [ticketTypeFilter, setTicketTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'today' | '7days' | '30days' | 'custom'>('all');
  const [customFromDate, setCustomFromDate] = useState<string>('');
  const [customToDate, setCustomToDate] = useState<string>('');
  const [pageIndex, setPageIndex] = useState<number>(1);
  const pageSize = 15;

  // 1. Fetch all events for switcher
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await eventApi.getEvents({ pageIndex: 1, pageSize: 100, sortBy: 'startdate_desc' });
        setAllEvents(res.items);
      } catch {
        // Silently ignore
      }
    };
    fetchEvents();
  }, []);

  // Compute calculated dates from dateFilterMode
  const { fromDateParam, toDateParam } = useMemo(() => {
    if (dateFilterMode === 'all') return { fromDateParam: undefined, toDateParam: undefined };

    const today = new Date();
    const todayStr = toLocalDateInputValue(today);

    if (dateFilterMode === 'today') {
      return { fromDateParam: todayStr, toDateParam: todayStr };
    }

    if (dateFilterMode === '7days') {
      const past = new Date();
      past.setDate(today.getDate() - 7);
      return { fromDateParam: toLocalDateInputValue(past), toDateParam: todayStr };
    }

    if (dateFilterMode === '30days') {
      const past = new Date();
      past.setDate(today.getDate() - 30);
      return { fromDateParam: toLocalDateInputValue(past), toDateParam: todayStr };
    }

    if (dateFilterMode === 'custom') {
      return {
        fromDateParam: customFromDate || undefined,
        toDateParam: customToDate || undefined,
      };
    }

    return { fromDateParam: undefined, toDateParam: undefined };
  }, [dateFilterMode, customFromDate, customToDate]);

  // 2. Fetch Ticket Operations Report
  const fetchOperationsReport = useCallback(async () => {
    if (!eventId) return;
    setIsLoading(true);
    setError(null);

    const filter: EventTicketOperationsFilterRequest = {
      fromDate: fromDateParam,
      toDate: toDateParam,
      ticketTypeName: ticketTypeFilter !== 'all' ? ticketTypeFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      searchTerm: searchTerm.trim() || undefined,
      pageIndex,
      pageSize,
    };

    try {
      const data = await adminApi.getEventTicketOperations(eventId, filter);
      setReportData(data);
    } catch {
      setError('Không thể tải dữ liệu vận hành vé cho sự kiện này.');
    } finally {
      setIsLoading(false);
    }
  }, [eventId, fromDateParam, toDateParam, ticketTypeFilter, statusFilter, searchTerm, pageIndex, pageSize]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (!cancelled) {
        await fetchOperationsReport();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOperationsReport]);

  const handleCopyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(token);
    toast.success('Đã sao chép mã Token vé!');
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleSelectDay = (dateStr: string) => {
    setDateFilterMode('custom');
    setCustomFromDate(dateStr);
    setCustomToDate(dateStr);
    setPageIndex(1);
    toast.success(`Đã lọc danh sách vé theo ngày ${dateStr}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Event Quick Switcher */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Link
              to="/admin/events"
              className="p-1.5 rounded-lg border border-[#E4E4E7] hover:bg-[#F4F4F5] text-[#71717A] hover:text-[#000000] transition-colors"
              title="Quay lại danh sách sự kiện"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <span className="text-xs font-bold text-[#71717A] uppercase tracking-wider">
              Vận hành & Đối soát vé theo sự kiện
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-[#000000]">
            {reportData?.eventTitle || 'Báo cáo Vận hành Vé Sự kiện'}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#71717A]">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2DC275]" />
              {reportData?.startTime ? formatDateTime(reportData.startTime) : '---'}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#2DC275]" />
              {reportData?.location || '---'}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5 text-[#2DC275]" />
              Sức chứa: <strong>{reportData?.totalCapacity.toLocaleString('vi-VN') || 0} vé</strong>
            </span>
          </div>
        </div>

        {/* Right: Quick Switcher Dropdown & Refresh */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          {allEvents.length > 0 && (
            <div className="relative">
              <select
                value={eventId}
                onChange={(e) => {
                  navigate(`/admin/events/${e.target.value}/tickets`);
                  setPageIndex(1);
                }}
                className="appearance-none bg-[#FAFAFA] border border-[#E4E4E7] rounded-xl text-xs font-bold text-[#18181B] py-2.5 pl-3.5 pr-8 focus:outline-hidden focus:border-[#2DC275] cursor-pointer"
              >
                {allEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title.length > 35 ? ev.title.slice(0, 35) + '...' : ev.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#71717A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            disabled={isLoading || !reportData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            title="Xuất danh sách vé hoặc bảng quyết toán doanh thu"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Xuất Báo Cáo Excel</span>
          </button>

          <button
            type="button"
            onClick={fetchOperationsReport}
            disabled={isLoading}
            className="p-2.5 bg-white border border-[#E4E4E7] rounded-xl hover:bg-[#F4F4F5] text-xs font-bold text-[#18181B] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 text-[#2DC275] ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && !isLoading && (
        <div className="p-6 bg-white border border-[#FCA5A5] rounded-2xl text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
          <p className="text-sm font-bold text-[#DC2626]">{error}</p>
          <button
            type="button"
            onClick={fetchOperationsReport}
            className="px-4 py-2 bg-[#DC2626] text-white rounded-lg text-xs font-bold"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 3 Summary KPI Cards */}
      {reportData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Vé Mua Mới */}
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#71717A] uppercase">Vé Bán Mới (Phát hành)</span>
              <div className="w-9 h-9 rounded-xl bg-[#EAFBF2] text-[#2DC275] flex items-center justify-center">
                <Ticket className="w-5 h-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-[#000000]">
                {reportData.totalSold.toLocaleString('vi-VN')} / {reportData.totalCapacity.toLocaleString('vi-VN')}
              </div>
              <p className="text-xs text-[#71717A] mt-0.5">
                Đạt{' '}
                <strong className="text-[#2DC275]">
                  {reportData.totalCapacity > 0
                    ? Math.round((reportData.totalSold / reportData.totalCapacity) * 100)
                    : 0}
                  %
                </strong>{' '}
                công suất sự kiện
              </p>
            </div>
            <div className="pt-2 border-t border-[#F4F4F5] space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#71717A]">Doanh thu bán gốc:</span>
                <strong className="font-extrabold text-[#000000]">
                  {formatCurrency(reportData.totalOriginalRevenue)}
                </strong>
              </div>
              {reportData.totalPending > 0 && (
                <div className="flex items-center justify-between text-[#D97706]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Đang giữ chỗ chờ thanh toán:
                  </span>
                  <strong className="font-bold">
                    {reportData.totalPending.toLocaleString('vi-VN')} vé
                  </strong>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Vé Đã Check-in */}
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#71717A] uppercase">Đã Check-in / Đổi vé cứng</span>
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-[#000000]">
                {reportData.totalCheckedIn.toLocaleString('vi-VN')} / {reportData.totalSold.toLocaleString('vi-VN')}
              </div>
              <p className="text-xs text-[#71717A] mt-0.5">
                Tỷ lệ khán giả vào cổng:{' '}
                <strong className="text-[#2563EB]">{reportData.checkInRate}%</strong>
              </p>
            </div>
            {/* Progress bar */}
            <div className="pt-2 border-t border-[#F4F4F5] space-y-1">
              <div className="w-full bg-[#E4E4E7] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#2563EB] h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, reportData.checkInRate)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 3: Giao Dịch Sàn Bán Lại (Resale) */}
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#71717A] uppercase">Giao Dịch Sàn Resale</span>
              <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                <Tag className="w-5 h-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-[#000000]">
                {reportData.totalResaleSold.toLocaleString('vi-VN')} / {reportData.totalResaleListed.toLocaleString('vi-VN')}
              </div>
              <p className="text-xs text-[#71717A] mt-0.5">
                Khớp lệnh thành công:{' '}
                <strong className="text-[#D97706]">
                  {reportData.totalResaleListed > 0
                    ? Math.round((reportData.totalResaleSold / reportData.totalResaleListed) * 100)
                    : 0}
                  %
                </strong>
              </p>
            </div>
            <div className="pt-2 border-t border-[#F4F4F5] flex items-center justify-between text-xs">
              <span className="text-[#71717A]">Giá trị khớp lệnh:</span>
              <strong className="font-extrabold text-[#000000]">
                {formatCurrency(reportData.totalResaleVolume)}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Date Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#71717A] mr-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Lọc ngày:
          </span>
          <button
            type="button"
            onClick={() => { setDateFilterMode('all'); setPageIndex(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              dateFilterMode === 'all'
                ? 'bg-[#000000] text-white'
                : 'bg-[#FAFAFA] text-[#71717A] hover:text-[#000000] border border-[#E4E4E7]'
            }`}
          >
            Tất cả các ngày
          </button>
          <button
            type="button"
            onClick={() => { setDateFilterMode('today'); setPageIndex(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              dateFilterMode === 'today'
                ? 'bg-[#000000] text-white'
                : 'bg-[#FAFAFA] text-[#71717A] hover:text-[#000000] border border-[#E4E4E7]'
            }`}
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => { setDateFilterMode('7days'); setPageIndex(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              dateFilterMode === '7days'
                ? 'bg-[#000000] text-white'
                : 'bg-[#FAFAFA] text-[#71717A] hover:text-[#000000] border border-[#E4E4E7]'
            }`}
          >
            7 ngày qua
          </button>
          <button
            type="button"
            onClick={() => { setDateFilterMode('30days'); setPageIndex(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              dateFilterMode === '30days'
                ? 'bg-[#000000] text-white'
                : 'bg-[#FAFAFA] text-[#71717A] hover:text-[#000000] border border-[#E4E4E7]'
            }`}
          >
            30 ngày qua
          </button>
        </div>

        {/* Custom date range pickers */}
        <div className="flex items-center gap-2 text-xs">
          <input
            type="date"
            value={customFromDate}
            onChange={(e) => {
              setCustomFromDate(e.target.value);
              setDateFilterMode('custom');
              setPageIndex(1);
            }}
            className="px-2.5 py-1.5 border border-[#E4E4E7] rounded-lg text-xs text-[#18181B]"
            placeholder="Từ ngày"
          />
          <span className="text-[#71717A]">-</span>
          <input
            type="date"
            value={customToDate}
            onChange={(e) => {
              setCustomToDate(e.target.value);
              setDateFilterMode('custom');
              setPageIndex(1);
            }}
            className="px-2.5 py-1.5 border border-[#E4E4E7] rounded-lg text-xs text-[#18181B]"
            placeholder="Đến ngày"
          />
        </div>
      </div>

      {/* 4. Daily Breakdown Table (Bảng số liệu tổng hợp theo từng ngày của Sự kiện) */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#F4F4F5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#2DC275]" />
            <h3 className="text-sm font-extrabold text-[#000000]">
              Thống kê Vận hành vé theo Từng Ngày của Sự kiện
            </h3>
          </div>
          <span className="text-xs text-[#71717A]">
            * Click vào một ngày bất kỳ để xem danh sách vé của ngày đó
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-[#71717A] font-bold">
                <th className="py-3 px-4">Ngày ghi nhận</th>
                <th className="py-3 px-4">Vé Mua Mới</th>
                <th className="py-3 px-4">Doanh thu Mua Mới</th>
                <th className="py-3 px-4">Vé Đã Check-in</th>
                <th className="py-3 px-4">Đăng Bán Lại</th>
                <th className="py-3 px-4">Resale Khớp Lệnh</th>
                <th className="py-3 px-4">Doanh số Resale</th>
                <th className="py-3 px-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {reportData?.dailyStats && reportData.dailyStats.length > 0 ? (
                reportData.dailyStats.map((stat) => (
                  <tr
                    key={stat.date}
                    onClick={() => handleSelectDay(stat.date)}
                    className="hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-bold text-[#18181B]">
                      {stat.date}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-[#000000]">
                      {stat.purchasedCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EAFBF2] text-[#2DC275] font-bold">
                          +{stat.purchasedCount} vé
                        </span>
                      ) : (
                        <span className="text-[#A1A1AA]">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#18181B]">
                      {stat.purchasedAmount > 0 ? formatCurrency(stat.purchasedAmount) : '-'}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-[#2563EB]">
                      {stat.checkedInCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold">
                          ✓ {stat.checkedInCount} vé
                        </span>
                      ) : (
                        <span className="text-[#A1A1AA]">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#D97706]">
                      {stat.resaleListedCount > 0 ? `${stat.resaleListedCount} vé` : '-'}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-[#059669]">
                      {stat.resaleSoldCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-bold">
                          {stat.resaleSoldCount} vé
                        </span>
                      ) : (
                        <span className="text-[#A1A1AA]">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#18181B]">
                      {stat.resaleSoldAmount > 0 ? formatCurrency(stat.resaleSoldAmount) : '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-[11px] font-bold text-[#2DC275] group-hover:underline">
                        Xem chi tiết &rarr;
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#71717A]">
                    Chưa có phát sinh giao dịch hoặc check-in nào trong khoảng thời gian đã chọn.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Detailed Ticket Items Table (Danh sách chi tiết từng vé của Sự kiện) */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#000000]">
              Danh sách Vé Chi Tiết ({reportData?.tickets.totalCount.toLocaleString('vi-VN') || 0} vé)
            </h3>
            <p className="text-xs text-[#71717A]">
              Theo dõi trạng thái check-in, soát vé, đổi vé cứng và giao dịch bán lại
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm mã QR, Tên, Email khách..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPageIndex(1);
              }}
              className="w-full pl-9 pr-3.5 py-2 border border-[#E4E4E7] rounded-xl text-xs text-[#18181B] placeholder-[#A1A1AA] focus:outline-hidden focus:border-[#2DC275]"
            />
          </div>
        </div>

        {/* Filter Tabs and Ticket Type dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F4F4F5]">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Tất cả vé' },
              { id: 'pending', label: 'Giữ chỗ chờ thanh toán' },
              { id: 'valid', label: 'Hợp lệ (Chưa check-in)' },
              { id: 'used', label: 'Đã Check-in / Đổi vé' },
              { id: 'resale_available', label: 'Đang rao bán Resale' },
              { id: 'resale_sold', label: 'Resale đã sang tên' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPageIndex(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#000000] text-white'
                    : 'bg-[#FAFAFA] text-[#71717A] hover:text-[#000000] border border-[#E4E4E7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Ticket Type selector */}
          {reportData?.ticketTypes && reportData.ticketTypes.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#71717A] font-semibold">Hạng vé:</span>
              <select
                value={ticketTypeFilter}
                onChange={(e) => {
                  setTicketTypeFilter(e.target.value);
                  setPageIndex(1);
                }}
                className="px-2.5 py-1.5 border border-[#E4E4E7] rounded-lg text-xs font-bold text-[#18181B] bg-white cursor-pointer focus:outline-hidden focus:border-[#2DC275]"
              >
                <option value="all">Tất cả hạng vé</option>
                {reportData.ticketTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto -mx-5 sm:-mx-6">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAFAFA] border-y border-[#E4E4E7] text-[#71717A] font-bold">
                <th className="py-3 px-4">Mã QR Token</th>
                <th className="py-3 px-4">Hạng vé</th>
                <th className="py-3 px-4">Khách hàng hiện tại</th>
                <th className="py-3 px-4">Trạng thái vé</th>
                <th className="py-3 px-4">Giá vé gốc</th>
                <th className="py-3 px-4">Chuyển nhượng</th>
                <th className="py-3 px-4">Ngày mua / Ngày phát hành</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {reportData?.tickets.items && reportData.tickets.items.length > 0 ? (
                reportData.tickets.items.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-[#F9FAFB] transition-colors">
                    {/* QR Code Token */}
                    <td className="py-3 px-4 font-mono font-bold text-[#18181B]">
                      {ticket.orderStatus === 'Pending' || !ticket.qrCodeToken ? (
                        <span className="font-sans text-[11px] font-semibold text-[#D97706] italic">
                          Chưa cấp (Chờ thanh toán)
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span>#{ticket.qrCodeToken.slice(0, 8)}...</span>
                          <button
                            type="button"
                            onClick={() => handleCopyToken(ticket.qrCodeToken)}
                            className="p-1 hover:text-[#000000] rounded hover:bg-[#E4E4E7] transition-colors cursor-pointer text-[#71717A]"
                            title="Sao chép Token vé"
                          >
                            {copiedToken === ticket.qrCodeToken ? (
                              <Check className="w-3 h-3 text-[#2DC275]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Ticket Type */}
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
                        {ticket.ticketTypeName}
                      </span>
                    </td>

                    {/* Owner Info */}
                    <td className="py-3 px-4">
                      <div>
                        <strong className="text-[#18181B] block">{ticket.ownerName}</strong>
                        <span className="text-[#71717A] text-[11px]">{ticket.ownerEmail}</span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4">
                      {ticket.orderStatus === 'Pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]">
                          <Clock className="w-3 h-3" /> Giữ chỗ chờ thanh toán
                        </span>
                      ) : ticket.isUsed ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                            <CheckCircle2 className="w-3 h-3" /> Đã Check-in / Đổi vé
                          </span>
                          {ticket.usedAt && (
                            <div className="text-[10px] text-[#71717A]">
                              Lúc: {formatDateTime(ticket.usedAt)}
                            </div>
                          )}
                        </div>
                      ) : ticket.isListedForResale ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                            <Tag className="w-3 h-3" /> Đang rao bán Resale
                          </span>
                          {ticket.resalePrice && (
                            <div className="text-[10px] text-[#D97706] font-bold">
                              Giá bán: {formatCurrency(ticket.resalePrice)}
                            </div>
                          )}
                        </div>
                      ) : ticket.resaleStatus === 'Sold' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                          <DollarSign className="w-3 h-3" /> Resale đã bán thành công
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EAFBF2] text-[#2DC275] border border-[#A7F3D0]">
                          <CheckCircle2 className="w-3 h-3" /> Hợp lệ (Chưa check-in)
                        </span>
                      )}
                    </td>

                    {/* Original Price */}
                    <td className="py-3 px-4 font-bold text-[#000000]">
                      {formatCurrency(ticket.originalPrice)}
                    </td>

                    {/* Transfer count */}
                    <td className="py-3 px-4 text-[#71717A]">
                      <span className="font-semibold">{ticket.transferCount} lần</span>
                    </td>

                    {/* Created at */}
                    <td className="py-3 px-4 text-[#71717A]">
                      {formatDateTime(ticket.createdAt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#71717A]">
                    Không tìm thấy vé nào phù hợp với bộ lọc đã chọn.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {reportData && reportData.tickets.totalPages > 1 && (
          <div className="pt-4 flex justify-center">
            <Pagination
              pageIndex={reportData.tickets.pageIndex}
              totalPages={reportData.tickets.totalPages}
              totalCount={reportData.tickets.totalCount}
              pageSize={pageSize}
              onPageChange={(page) => setPageIndex(page)}
            />
          </div>
        )}
      </div>

      {/* Modal Xuất Báo Cáo Excel Sự Kiện */}
      <ExportEventModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        eventId={eventId || ''}
        eventTitle={reportData?.eventTitle || 'Sự kiện'}
      />
    </div>
  );
};
