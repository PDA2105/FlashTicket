export interface OrderItemRequest {
  ticketTypeId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  items: OrderItemRequest[];
}

export interface OrderItemResponse {
  ticketTypeId: string;
  ticketTypeName: string;
  quantity: number;
  price: number;
}

export interface OrderResponse {
  orderId: string;
  userId: string;
  userName: string;
  totalPrice: number;
  status: 'Pending' | 'Paid' | 'Cancelled' | 'Expired' | string;
  cancelReason?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  details: OrderItemResponse[];
}

export interface CancelOrderRequest {
  reason: string;
}

export interface OrderQueryParams {
  pageIndex?: number;
  pageSize?: number;
  sortBy?: string;
}

