export interface IssuedTicketResponse {
  id: string;
  orderId: string;
  orderDetailId: string;
  ticketTypeId: string;
  ticketTypeName: string;
  eventName: string;
  eventLocation: string;
  eventDate: string;
  ticketCode: string;
  isUsed: boolean;
  usedAt?: string | null;
  issuedAt: string;
}

export interface CreatePaymentUrlResponse {
  paymentUrl: string;
}

export interface VnPayIpnResponse {
  rspCode: string;
  message: string;
}
