using System;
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
}
