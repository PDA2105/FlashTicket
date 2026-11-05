import { axiosClient } from '../../../api/axiosClient';
import type {
  ResaleEventSummary,
  ResaleListing,
  CreateResaleListingRequest,
  PurchaseResaleTicketResponse,
} from '../types/resale.types';

export const resaleApi = {
  /**
   * Lấy danh sách các sự kiện hiện đang có vé pass lại (GET /api/resale-tickets/events)
   */
  getResaleEvents: async (): Promise<ResaleEventSummary[]> => {
    return await axiosClient.get<unknown, ResaleEventSummary[]>('/resale-tickets/events');
  },

  /**
   * Lấy danh sách các vé đang được niêm yết bán lại của một sự kiện (GET /api/resale-tickets/events/{eventId})
   */
  getListingsByEvent: async (eventId: string): Promise<ResaleListing[]> => {
    return await axiosClient.get<unknown, ResaleListing[]>(`/resale-tickets/events/${eventId}`);
  },

  /**
   * Đăng bán lại một chiếc vé lên sàn Resale (POST /api/resale-tickets/list)
   */
  createListing: async (data: CreateResaleListingRequest): Promise<ResaleListing> => {
    return await axiosClient.post<unknown, ResaleListing>('/resale-tickets/list', data);
  },

  /**
   * Hủy niêm yết bán lại vé theo listingId (POST /api/resale-tickets/{id}/cancel)
   */
  cancelListing: async (id: string): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>(`/resale-tickets/${id}/cancel`);
  },

  /**
   * Hủy niêm yết bán lại vé theo ticketItemId (POST /api/resale-tickets/ticket/{ticketItemId}/cancel)
   */
  cancelListingByTicket: async (ticketItemId: string): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>(`/resale-tickets/ticket/${ticketItemId}/cancel`);
  },

  /**
   * Mua vé bán lại trên sàn Resale (POST /api/resale-tickets/{id}/purchase)
   */
  purchaseListing: async (id: string): Promise<PurchaseResaleTicketResponse> => {
    return await axiosClient.post<unknown, PurchaseResaleTicketResponse>(`/resale-tickets/${id}/purchase`);
  },
};

