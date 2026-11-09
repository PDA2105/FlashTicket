export interface EventSummaryDto {
  id: string;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  createdAt: string;
  minPrice?: number; // Giá vé khởi điểm thấp nhất
  totalAvailableTickets?: number;
  totalTickets?: number;
  category?: string;
}

export interface TrendingEventDto extends EventSummaryDto {
  soldCount: number;
  dailyRevenue: number;
  rank: number;
}

export interface TicketDto {
  id: string;
  ticketType: string;
  price: number;
  totalQuantity: number;
  availableQuantity: number;
}

export interface EventDetailDto extends EventSummaryDto {
  tickets: TicketDto[];
}

// Khớp 100% với EventQueryParameters.cs của Backend ở Buổi 8 & 13
export interface EventQueryParameters {
  searchTerm?: string;
  category?: string;
  sortBy?: string;
  minPrice?: number;
  maxPrice?: number;
  pageIndex?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
