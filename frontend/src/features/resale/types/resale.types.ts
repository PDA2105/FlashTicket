export interface ResaleEventSummary {
  eventId: string;
  eventTitle: string;
  eventDescription: string;
  location: string;
  startTime: string;
  endTime: string;
  availableResaleTicketsCount: number;
  minResalePrice: number;
  maxResalePrice: number;
}

export interface ResaleListing {
  id: string;
  ticketItemId: string;
  eventId: string;
  eventTitle: string;
  eventLocation: string;
  eventStartTime: string;
  eventEndTime: string;
  ticketTypeName: string;
  originalPrice: number;
  resalePrice: number;
  discountAmount: number;
  discountPercent: number;
  sellerId: string;
  sellerName: string;
  status: 'Available' | 'Sold' | 'Cancelled';
  note?: string;
  createdAt: string;
}

export interface CreateResaleListingRequest {
  ticketItemId: string;
  resalePrice: number;
  note?: string;
}

export interface PurchaseResaleTicketResponse {
  success: boolean;
  message: string;
  newTicketItemId: string;
  newQrCodeToken: string;
  eventId: string;
  eventTitle: string;
  ticketTypeName: string;
  pricePaid: number;
  purchasedAt: string;
}

