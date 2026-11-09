import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  MapPin,
  Clock,
  RefreshCw,
  Ticket,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventApi } from '../../events/api/eventApi';
import type { EventSummaryDto, PagedResult } from '../../events/types/event.types';
import { Pagination } from '../../../components/common/Pagination';
import { AdminCreateEventModal } from '../components/AdminCreateEventModal';
import { AdminEditEventModal } from '../components/AdminEditEventModal';
import { AdminDeleteEventModal } from '../components/AdminDeleteEventModal';
import { ExportEventModal } from '../components/ExportEventModal';
import {
  formatCurrency,
  formatEventDate,
  extractEventImage,
  getEventStatus,
  DEFAULT_EVENT_IMAGE,
} from '../../../utils/formatters';

export const AdminEventsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const pageIndex = Number(searchParams.get('pageIndex')) || 1;
  const pageSize = 10;
  const [searchTerm, setSearchTerm] = useState('');

  const [eventsData, setEventsData] = useState<PagedResult<EventSummaryDto>>({
    items: [],
    pageIndex: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventSummaryDto | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventSummaryDto | null>(null);
  const [exportingEvent, setExportingEvent] = useState<EventSummaryDto | null>(null);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await eventApi.getEvents({
        pageIndex,
        pageSize,
        searchTerm: searchTerm.trim() || undefined,
        sortBy: 'startdate_desc',
      });
      setEventsData(response);
    } catch {
      toast.error('Không thể tải danh sách sự kiện quản trị!');
    } finally {
      setIsLoading(false);
    }
  }, [pageIndex, pageSize, searchTerm]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handlePageChange = (newPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('pageIndex', newPage.toString());
    setSearchParams(nextParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000000] tracking-tight">
            Quản Lý Sự Kiện & Kho Vé
          </h1>
          <p className="text-xs text-[#71717A] mt-1">
            Tạo mới, chỉnh sửa và quản lý mở bán các hạng vé cho toàn bộ chương trình trên sàn.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchEvents()}
            disabled={isLoading}
            className="p-2.5 rounded-lg border border-[#E4E4E7] text-[#71717A] hover:text-[#000000] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-[#000000] bg-[#2DC275] hover:bg-[#26AD67] transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Sự Kiện Mới</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-xl border border-[#E4E4E7] p-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchEvents()}
            placeholder="Tìm kiếm theo tên sự kiện hoặc địa điểm tổ chức..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#E4E4E7] focus:outline-hidden focus:border-[#2DC275]"
          />
        </div>
        <button
          type="button"
          onClick={() => fetchEvents()}
          className="px-4 py-2 bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
        >
          Tìm kiếm
        </button>
      </div>

      {/* Events Table */}
      <div className="bg-white rounded-xl border border-[#E4E4E7] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#18181B]">
            <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
              <tr>
                <th className="py-3.5 px-4">Sự Kiện</th>
                <th className="py-3.5 px-4">Trạng Thái</th>
                <th className="py-3.5 px-4">Thời Gian</th>
                <th className="py-3.5 px-4">Địa Điểm</th>
                <th className="py-3.5 px-4">Giá Khởi Điểm</th>
                <th className="py-3.5 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#71717A]">
                    Đang tải dữ liệu sự kiện...
                  </td>
                </tr>
              ) : eventsData.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#71717A]">
                    Chưa có sự kiện nào phù hợp. Hãy bấm nút &ldquo;Tạo Sự Kiện Mới&rdquo; để bắt đầu!
                  </td>
                </tr>
              ) : (
                eventsData.items.map((event) => {
                  const bannerUrl = extractEventImage(event.description);
                  const statusInfo = getEventStatus(event.startTime, event.endTime);

                  return (
                    <tr key={event.id} className="hover:bg-[#FAFAFA] transition-colors">
                      {/* Cột Sự Kiện */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={bannerUrl}
                            alt={event.title}
                            className="w-16 h-10 rounded-md object-cover border border-[#E4E4E7] shrink-0 bg-[#18181B]"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = DEFAULT_EVENT_IMAGE;
                            }}
                          />
                          <div>
                            <div className="font-bold text-sm text-[#000000] line-clamp-1">{event.title}</div>
                            <span className="text-[10px] text-[#71717A] font-mono">
                              ID: {event.id.slice(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Cột Trạng Thái (Mới thêm sau Sự Kiện và trước Thời Gian) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${statusInfo.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* Cột Thời Gian */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-semibold text-[#18181B]">
                          <Clock className="w-3.5 h-3.5 text-[#2DC275]" />
                          <span>{formatEventDate(event.startTime)}</span>
                        </div>
                      </td>

                      {/* Cột Địa Điểm */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1 text-[#71717A] max-w-[200px] truncate">
                          <MapPin className="w-3 h-3 shrink-0 text-[#18181B]" />
                          <span className="truncate">{event.location}</span>
                        </div>
                      </td>

                      {/* Cột Giá Khởi Điểm */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-extrabold text-[#000000]">
                        {formatCurrency(event.minPrice)}
                      </td>

                      {/* Cột Thao Tác */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/admin/events/${event.id}/tickets`}
                            title="Vận hành & Đối soát vé theo ngày"
                            className="p-1.5 rounded-md text-[#2DC275] hover:bg-[#EAFBF2] transition-colors inline-flex items-center"
                          >
                            <Ticket className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => setExportingEvent(event)}
                            title="Xuất báo cáo Excel (Vé & Quyết toán)"
                            className="p-1.5 rounded-md text-[#D97706] hover:bg-[#FEF3C7] transition-colors cursor-pointer inline-flex items-center"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          <Link
                            to={`/events/${event.id}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Xem trên trang công khai"
                            className="p-1.5 rounded-md text-[#71717A] hover:text-[#000000] hover:bg-[#F4F4F5] transition-colors inline-flex items-center"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => setEditingEvent(event)}
                            title="Chỉnh sửa sự kiện"
                            className="p-1.5 rounded-md text-[#2563EB] hover:bg-[#EFF6FF] transition-colors cursor-pointer inline-flex items-center"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingEvent(event)}
                            title="Xóa sự kiện"
                            className="p-1.5 rounded-md text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer inline-flex items-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-[#E4E4E7]">
          <Pagination
            pageIndex={eventsData.pageIndex}
            totalPages={eventsData.totalPages}
            totalCount={eventsData.totalCount}
            pageSize={eventsData.pageSize}
            onPageChange={handlePageChange}
          />
        </div>
      </div>

      {/* Modal Tạo Sự Kiện Mới */}
      <AdminCreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => fetchEvents()}
      />

      {/* Modal Chỉnh Sửa Sự Kiện */}
      <AdminEditEventModal
        isOpen={Boolean(editingEvent)}
        event={editingEvent}
        onClose={() => setEditingEvent(null)}
        onSuccess={() => fetchEvents()}
      />

      {/* Modal Xác Nhận Xóa Sự Kiện */}
      <AdminDeleteEventModal
        isOpen={Boolean(deletingEvent)}
        event={deletingEvent}
        onClose={() => setDeletingEvent(null)}
        onSuccess={() => fetchEvents()}
      />

      {/* Modal Xuất Báo Cáo Excel Từng Sự Kiện */}
      {exportingEvent && (
        <ExportEventModal
          isOpen={Boolean(exportingEvent)}
          onClose={() => setExportingEvent(null)}
          eventId={exportingEvent.id}
          eventTitle={exportingEvent.title}
        />
      )}
    </div>
  );
};
