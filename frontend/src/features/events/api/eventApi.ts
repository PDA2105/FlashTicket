import { axiosClient } from '../../../api/axiosClient';
import type { 
  EventSummaryDto, 
  EventDetailDto, 
  EventQueryParameters, 
  PagedResult,
  TrendingEventDto 
} from '../types/event.types';

export const eventApi = {
  // GET /api/events với đầy đủ tham số phân trang, tìm kiếm và lọc giá
  getEvents: async (params?: EventQueryParameters): Promise<PagedResult<EventSummaryDto>> => {
    const response = await axiosClient.get<unknown, PagedResult<EventSummaryDto>>('/events', {
      params,
    });
    return response;
  },

  // GET /api/events/trending lấy danh sách show xu hướng / bán chạy nhất
  getTrendingEvents: async (limit: number = 5): Promise<TrendingEventDto[]> => {
    const response = await axiosClient.get<unknown, TrendingEventDto[]>('/events/trending', {
      params: { limit },
    });
    return response;
  },

  // GET /api/events/{id} xem chi tiết
  getEventById: async (id: string): Promise<EventDetailDto> => {
    const response = await axiosClient.get<unknown, EventDetailDto>(`/events/${id}`);
    return response;
  },
};
