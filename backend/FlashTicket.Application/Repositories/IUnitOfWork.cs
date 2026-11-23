using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Repositories;

/// <summary>
/// Unit of Work — điều phối toàn bộ giao dịch với Database.
/// </summary>
public interface IUnitOfWork : IDisposable
{
    IEventRepository Events { get; }
    ITicketRepository Tickets { get; }
    IUserRepository Users { get; }
    IOrderRepository Orders { get; }
    ITicketItemRepository TicketItems { get; }
    IIssuedTicketRepository IssuedTickets { get; }
    ITicketTransferHistoryRepository TicketTransferHistories { get; }
    ITicketResaleRepository TicketResales { get; }

    // Quản lý Explicit Transactions
    Task BeginTransactionAsync(CancellationToken cancellationToken = default);
    Task CommitTransactionAsync(CancellationToken cancellationToken = default);
    Task RollbackTransactionAsync(CancellationToken cancellationToken = default);

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
