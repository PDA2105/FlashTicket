using FlashTicket.Application.Repositories;
using Microsoft.EntityFrameworkCore.Storage;

namespace FlashTicket.Infrastructure.Repositories;

public class UnitOfWork : IUnitOfWork
{
    // Một DbContext duy nhất cho toàn bộ UnitOfWork
    private readonly FlashTicketDbContext _context;
    private IDbContextTransaction? _currentTransaction;

    // Lazy initialization — chỉ tạo Repository khi lần đầu được truy cập
    private IEventRepository? _events;
    private ITicketRepository? _tickets;
    private IUserRepository? _users;
    private IOrderRepository? _orders;

    public UnitOfWork(FlashTicketDbContext context)
    {
        _context = context;
    }

    // Truyền chính _context này vào tất cả Repository
    // → Đảm bảo tất cả Repository thấy cùng một trạng thái ChangeTracker
    public IEventRepository Events
        => _events ??= new EventRepository(_context);

    public ITicketRepository Tickets
        => _tickets ??= new TicketRepository(_context);

    public IUserRepository Users
        => _users ??= new UserRepository(_context);

    public IOrderRepository Orders
        => _orders ??= new OrderRepository(_context);

public IDbContextTransaction? CurrentTransaction => _currentTransaction;

    public async Task BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_currentTransaction != null)
        {
            return; // Đã có transaction đang chạy
        }
        _currentTransaction = await _context.Database.BeginTransactionAsync(cancellationToken);
    }

    public async Task CommitTransactionAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await _context.SaveChangesAsync(cancellationToken);
            if (_currentTransaction != null)
            {
                await _currentTransaction.CommitAsync(cancellationToken);
            }
        }
        catch
        {
            await RollbackTransactionAsync(cancellationToken);
            throw;
        }
        finally
        {
            if (_currentTransaction != null)
            {
                _currentTransaction.Dispose();
                _currentTransaction = null;
            }
        }
    }

    public async Task RollbackTransactionAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            if (_currentTransaction != null)
            {
                await _currentTransaction.RollbackAsync(cancellationToken);
            }
        }
        finally
        {
            if (_currentTransaction != null)
            {
                _currentTransaction.Dispose();
                _currentTransaction = null;
            }
        }
    }

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }

    public void Dispose()
    {
        _currentTransaction?.Dispose();
        _context.Dispose();
        GC.SuppressFinalize(this);
    }
}