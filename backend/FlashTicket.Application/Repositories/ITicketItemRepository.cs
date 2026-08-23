using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Repositories;

public interface ITicketItemRepository : IGenericRepository<TicketItem>
{
    Task<TicketItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<TicketItem?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default);
}
