import { axiosClient } from '../../../api/axiosClient';
import type { CreatePaymentUrlResponse, IssuedTicketResponse } from '../types/payment.types';

export const paymentApi = {
  /**
   * Tạo đường dẫn thanh toán VNPay Sandbox (POST /api/payments/create-url/{orderId})
   */
  createPaymentUrl: async (orderId: string): Promise<CreatePaymentUrlResponse> => {
    const response = await axiosClient.post<unknown, CreatePaymentUrlResponse>(
      `/payments/create-url/${orderId}`
    );
    return response;
  },

  /**
   * Lấy danh sách vé điện tử đã phát hành theo OrderId (GET /api/payments/orders/{orderId}/tickets)
   */
  getIssuedTickets: async (orderId: string): Promise<IssuedTicketResponse[]> => {
    const response = await axiosClient.get<unknown, IssuedTicketResponse[]>(
      `/payments/orders/${orderId}/tickets`
    );
    return response;
  },
};
