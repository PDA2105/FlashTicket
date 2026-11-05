using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Repositories;

public interface ITicketItemRepository : IGenericRepository<TicketItem>
{
    Task<TicketItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<TicketItem?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default);
    Task<List<TicketItem>> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<List<TicketItem>> GetByOrderIdAsync(Guid orderId, CancellationToken cancellationToken = default);
    Task<TicketItem?> GetByQrCodeTokenAsync(string qrCodeToken, CancellationToken cancellationToken = default);
}
