export interface EventSummaryDto {
  id: string;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  createdAt: string;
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

export interface EventQueryParameters {
  pageIndex?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
}
