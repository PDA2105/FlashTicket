import { axiosClient } from '../../../api/axiosClient';
import type {
  TicketItemResponse,
  TransferTicketRequest,
  CheckInTicketRequest,
  CheckInTicketResponse,
} from '../types/ticket.types';

export const ticketApi = {
  /**
   * Lấy danh sách toàn bộ vé điện tử của người dùng hiện tại (GET /api/tickets/my-tickets)
   */
  getMyTickets: async (): Promise<TicketItemResponse[]> => {
    return await axiosClient.get<unknown, TicketItemResponse[]>('/tickets/my-tickets');
  },

  /**
   * Lấy danh sách vé điện tử thuộc một đơn hàng cụ thể (GET /api/tickets/order/{orderId})
   */
  getTicketsByOrder: async (orderId: string): Promise<TicketItemResponse[]> => {
    return await axiosClient.get<unknown, TicketItemResponse[]>(`/tickets/order/${orderId}`);
  },

  /**
   * Chuyển nhượng vé cho người dùng khác theo Email (POST /api/tickets/transfer)
   */
  transferTicket: async (data: TransferTicketRequest): Promise<TicketItemResponse> => {
    return await axiosClient.post<unknown, TicketItemResponse>('/tickets/transfer', data);
  },

  /**
   * Soát vé / Đổi vé cứng tại cổng bằng mã QR Code Token (POST /api/tickets/check-in)
   */
  checkInTicket: async (data: CheckInTicketRequest): Promise<CheckInTicketResponse> => {
    return await axiosClient.post<unknown, CheckInTicketResponse>('/tickets/check-in', data);
  },
};

