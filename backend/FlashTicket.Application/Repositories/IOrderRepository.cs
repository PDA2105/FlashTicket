using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Repositories;

public interface IOrderRepository : IGenericRepository<Order>
{
    Task<Order?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default);
}
