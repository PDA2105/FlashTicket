using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Resale;

namespace FlashTicket.Application.Services;

public interface IResaleTicketService
{
    /// <summary>
    /// Lấy danh sách các sự kiện hiện đang có vé pass lại trên sàn Resale
    /// </summary>
    Task<List<ResaleEventSummaryResponse>> GetResaleEventsAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Lấy danh sách các vé đang được niêm yết bán lại của một sự kiện cụ thể
    /// </summary>
    Task<List<ResaleListingResponse>> GetListingsByEventIdAsync(Guid eventId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Đăng bán lại một chiếc vé chưa sử dụng lên sàn Resale
    /// </summary>
    Task<ResaleListingResponse> CreateListingAsync(
        Guid sellerId, 
        CreateResaleListingRequest request, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Hủy niêm yết bán lại vé và khôi phục mã QR vé cho người bán
    /// </summary>
    Task<bool> CancelListingAsync(
        Guid sellerId, 
        Guid listingId, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Hủy niêm yết bán lại vé theo mã vé (TicketItemId)
    /// </summary>
    Task<bool> CancelListingByTicketItemIdAsync(
        Guid sellerId, 
        Guid ticketItemId, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Mua lại vé chuyển nhượng an toàn trên sàn Resale (Atomic Transaction: sang tên, hủy QR cũ, sinh QR mới)
    /// </summary>
    Task<PurchaseResaleTicketResponse> PurchaseResaleTicketAsync(
        Guid buyerId, 
        Guid listingId, 
        CancellationToken cancellationToken = default);
}

