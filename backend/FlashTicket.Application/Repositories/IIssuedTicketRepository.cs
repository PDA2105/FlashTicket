using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Repositories;

public interface IIssuedTicketRepository : IGenericRepository<IssuedTicket>
{
    Task<List<IssuedTicket>> GetByOrderIdAsync(Guid orderId, CancellationToken cancellationToken = default);
}
