using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Tickets;

namespace FlashTicket.Application.Services;

public interface ITicketService
{
    /// <summary>
    /// Chuyển nhượng vé sang tài khoản khác với quy định tối đa 2 lần / vé cho 1 event (Anti-scalping)
    /// </summary>
    Task<TicketItemResponse> TransferTicketAsync(
        Guid currentUserId, 
        TransferTicketRequest request, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Lấy danh sách toàn bộ vé thuộc sở hữu của người dùng hiện tại
    /// </summary>
    Task<List<TicketItemResponse>> GetMyTicketsAsync(
        Guid userId, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Lấy danh sách vé điện tử theo mã đơn hàng đã thanh toán
    /// </summary>
    Task<List<TicketItemResponse>> GetTicketsByOrderIdAsync(
        Guid orderId, 
        Guid userId, 
        bool isAdmin, 
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Soát vé / Đổi vé cứng tại quầy thông qua quét mã QR Code Token
    /// </summary>
    Task<CheckInTicketResponse> CheckInTicketAsync(
        CheckInTicketRequest request, 
        CancellationToken cancellationToken = default);
}
