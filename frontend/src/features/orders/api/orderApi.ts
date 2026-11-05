import { axiosClient } from '../../../api/axiosClient';
import type { PagedResult } from '../../../types/api';
import type {
  CreateOrderRequest,
  OrderResponse,
  CancelOrderRequest,
  OrderQueryParams,
} from '../types/order.types';

export const orderApi = {
  /**
   * Tạo đơn hàng mới (POST /api/orders)
   */
  createOrder: async (data: CreateOrderRequest): Promise<OrderResponse> => {
    const response = await axiosClient.post<unknown, OrderResponse>('/orders', data);
    return response;
  },

  /**
   * Lấy chi tiết đơn hàng theo Id (GET /api/orders/{id})
   */
  getOrderById: async (id: string): Promise<OrderResponse> => {
    const response = await axiosClient.get<unknown, OrderResponse>(`/orders/${id}`);
    return response;
  },

  /**
   * Lấy danh sách lịch sử đơn hàng cá nhân (GET /api/orders/my-orders)
   */
  getMyOrders: async (params?: OrderQueryParams): Promise<PagedResult<OrderResponse>> => {
    const response = await axiosClient.get<unknown, PagedResult<OrderResponse>>('/orders/my-orders', {
      params,
    });
    return response;
  },

  /**
   * Hủy đơn hàng và hoàn trả tồn kho vé (POST /api/orders/{id}/cancel)
   */
  cancelOrder: async (id: string, data: CancelOrderRequest): Promise<OrderResponse> => {
    const response = await axiosClient.post<unknown, OrderResponse>(`/orders/${id}/cancel`, data);
    return response;
  },

  /**
   * Xác nhận thanh toán thành công đơn hàng (POST /api/orders/{id}/pay)
   */
  payOrder: async (id: string): Promise<OrderResponse> => {
    const response = await axiosClient.post<unknown, OrderResponse>(`/orders/${id}/pay`);
    return response;
  },
};

