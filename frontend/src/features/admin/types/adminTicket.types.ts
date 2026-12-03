export interface DailyEventTicketStat {
  date: string; // "yyyy-MM-dd"
  purchasedCount: number;
  purchasedAmount: number;
  checkedInCount: number;
  resaleListedCount: number;
  resaleSoldCount: number;
  resaleSoldAmount: number;
}

export interface EventTicketItemOperation {
  id: string;
  orderId: string;
  orderStatus: 'Pending' | 'Paid' | 'Cancelled' | 'Expired';
  ticketTypeName: string;
  originalPrice: number;
  ownerName: string;
  ownerEmail: string;
  qrCodeToken: string;
  isUsed: boolean;
  usedAt?: string;
  isListedForResale: boolean;
  resaleStatus?: 'Available' | 'Sold' | 'Cancelled' | null;
  resalePrice?: number;
  transferCount: number;
  createdAt: string;
}

export interface PagedTicketsResult {
  items: EventTicketItemOperation[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface EventTicketOperationsResponse {
  eventId: string;
  eventTitle: string;
  location: string;
  startTime: string;
  endTime?: string;
  totalCapacity: number;
  totalSold: number;
  totalPending: number;
  totalCheckedIn: number;
  checkInRate: number;
  totalResaleListed: number;
  totalResaleSold: number;
  totalOriginalRevenue: number;
  totalResaleVolume: number;
  ticketTypes: string[];
  dailyStats: DailyEventTicketStat[];
  tickets: PagedTicketsResult;
}

export interface EventTicketOperationsFilterRequest {
  fromDate?: string;
  toDate?: string;
  ticketTypeName?: string;
  status?: string; // "all", "pending", "valid", "used", "resale_available", "resale_sold"
  searchTerm?: string;
  pageIndex?: number;
  pageSize?: number;
}

