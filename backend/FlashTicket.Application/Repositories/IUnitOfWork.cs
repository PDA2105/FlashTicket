using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Repositories;

/// <summary>
/// Unit of Work — điều phối toàn bộ giao dịch với Database.
///
/// Một UnitOfWork = một "phiên làm việc" với DB trong một request.
/// Tất cả Repository bên trong dùng chung một DbContext.
/// </summary>
public interface IUnitOfWork : IDisposable
{
    IEventRepository Events { get; }
    ITicketRepository Tickets { get; }
    IUserRepository Users { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}