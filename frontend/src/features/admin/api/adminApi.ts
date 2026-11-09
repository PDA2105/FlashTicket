import { axiosClient } from '../../../api/axiosClient';
import type {
  FinanceReportResponse,
  CreateEventPayload,
  UpdateEventPayload,
} from '../types/admin.types';
import type {
  EventTicketOperationsResponse,
  EventTicketOperationsFilterRequest,
} from '../types/adminTicket.types';
import type { EventDetailDto } from '../../events/types/event.types';

export const adminApi = {
  /**
   * Lấy báo cáo tài chính, doanh thu và chiết khấu (GET /api/admin/reports/finance)
   */
  getFinanceReport: async (commissionRate = 0.05): Promise<FinanceReportResponse> => {
    const response = await axiosClient.get<unknown, FinanceReportResponse>(
      '/admin/reports/finance',
      {
        params: { commissionRate },
      }
    );
    return response;
  },

  /**
   * Tạo sự kiện mới kèm các hạng vé (POST /api/events)
   */
  createEvent: async (payload: CreateEventPayload): Promise<EventDetailDto> => {
    const response = await axiosClient.post<unknown, { message: string; data: EventDetailDto }>(
      '/events',
      payload
    );
    return response.data || (response as unknown as EventDetailDto);
  },

  /**
   * Cập nhật thông tin sự kiện (PUT /api/events/{id})
   */
  updateEvent: async (id: string, payload: UpdateEventPayload): Promise<EventDetailDto> => {
    const response = await axiosClient.put<unknown, { message: string; data: EventDetailDto }>(
      `/events/${id}`,
      payload
    );
    return response.data || (response as unknown as EventDetailDto);
  },

  /**
   * Xóa mềm sự kiện (DELETE /api/events/{id})
   */
  deleteEvent: async (id: string): Promise<void> => {
    await axiosClient.delete(`/events/${id}`);
  },

  /**
   * Lấy báo cáo vận hành vé chi tiết của sự kiện theo ngày (GET /api/admin/reports/events/{eventId}/ticket-operations)
   */
  getEventTicketOperations: async (
    eventId: string,
    params?: EventTicketOperationsFilterRequest
  ): Promise<EventTicketOperationsResponse> => {
    const response = await axiosClient.get<unknown, EventTicketOperationsResponse>(
      `/admin/reports/events/${eventId}/ticket-operations`,
      { params }
    );
    return response;
  },

  /**
   * Tải lên hình ảnh Poster / Banner cho Sự kiện (Hỗ trợ mọi kích thước và định dạng ảnh)
   */
  uploadImage: async (file: File): Promise<{ url: string; fileName: string; size: number }> => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      // Ưu tiên endpoint /events/upload-image (thuộc EventController sẵn có của hệ thống)
      const response = await axiosClient.post<unknown, { url: string; fileName: string; size: number }>(
        '/events/upload-image',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response;
    } catch (err: any) {
      // Nếu /events/upload-image trả về 404 thì fallback thử /upload/image
      if (err?.response?.status === 404) {
        const fallbackResponse = await axiosClient.post<unknown, { url: string; fileName: string; size: number }>(
          '/upload/image',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );
        return fallbackResponse;
      }
      throw err;
    }
  },
};

