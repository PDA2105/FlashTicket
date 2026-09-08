import { axiosClient } from '../../../api/axiosClient';
import type { PagedResult } from '../../../types/api';
import type { EventDetailDto, EventQueryParameters, EventSummaryDto } from '../types/event.types';

export const eventApi = {
  // Lấy danh sách sự kiện có phân trang, tìm kiếm
  getEvents: (params?: EventQueryParameters): Promise<PagedResult<EventSummaryDto>> => {
    return axiosClient.get('/events', { params }) as unknown as Promise<PagedResult<EventSummaryDto>>;
  },

  // Lấy chi tiết sự kiện theo ID
  getEventById: (id: string): Promise<EventDetailDto> => {
    return axiosClient.get(`/events/${id}`) as unknown as Promise<EventDetailDto>;
  },
};
