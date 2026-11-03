export interface EventFinanceSummary {
  eventId: string;
  eventTitle: string;
  location: string;
  startTime: string;
  totalTickets: number;
  soldTickets: number;
  availableTickets: number;
  occupancyRate: number; // % vé đã bán
  grossRevenue: number;  // Doanh thu gộp (VND)
  platformFee: number;   // Chiết khấu sàn FlashTicket thu
  netPayout: number;      // Thực nhận của Ban Tổ Chức
}

export interface FinanceReportResponse {
  totalGrossRevenue: number;
  commissionRate: number;
  totalPlatformFee: number;
  totalNetPayout: number;
  totalTicketsSold: number;
  totalEventsCount: number;
  events: EventFinanceSummary[];
}

export interface CreateTicketTierInput {
  ticketType: string;
  price: number;
  totalQuantity: number;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  tickets: CreateTicketTierInput[];
}

export interface UpdateTicketTierInput {
  id: string;
  price: number;
}

export interface UpdateEventPayload {
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  tickets?: UpdateTicketTierInput[];
}
