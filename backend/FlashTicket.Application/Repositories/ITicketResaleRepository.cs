using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Repositories;

public interface ITicketResaleRepository : IGenericRepository<TicketResaleListing>
{
    Task<TicketResaleListing?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default);
    Task<List<TicketResaleListing>> GetActiveListingsByEventIdAsync(Guid eventId, CancellationToken cancellationToken = default);
    Task<List<TicketResaleListing>> GetActiveListingsAsync(CancellationToken cancellationToken = default);
    Task<List<TicketResaleListing>> GetListingsBySellerIdAsync(Guid sellerId, CancellationToken cancellationToken = default);
}

