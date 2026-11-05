export interface TicketItemResponse {
  id: string;
  orderId: string;
  ticketId: string;
  ticketTypeName: string;
  price: number;
  eventTitle: string;
  eventLocation: string;
  eventStartTime?: string;
  eventEndTime?: string;
  ownerId: string;
  ownerName: string;
  qrCodeToken: string;
  transferCount: number;
  maxAllowedTransfers: number;
  isUsed: boolean;
  isListedForResale?: boolean;
  activeResaleListingId?: string;
  resalePrice?: number;
  createdAt: string;
}

export interface TransferTicketRequest {
  ticketItemId: string;
  receiverEmail: string;
}

export interface CheckInTicketRequest {
  qrCodeToken: string;
}

export interface CheckInTicketResponse {
  success: boolean;
  message: string;
  ticket?: TicketItemResponse;
  checkedInAt?: string;
}

