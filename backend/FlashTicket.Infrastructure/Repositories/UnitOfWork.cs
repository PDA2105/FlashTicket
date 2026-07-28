using FlashTicket.Application.Repositories;

namespace FlashTicket.Infrastructure.Repositories;

public class UnitOfWork : IUnitOfWork
{
    // Một DbContext duy nhất cho toàn bộ UnitOfWork
    private readonly FlashTicketDbContext _context;

    // Lazy initialization — chỉ tạo Repository khi lần đầu được truy cập
    private IEventRepository? _events;
    private ITicketRepository? _tickets;
    private IUserRepository? _users;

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

    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }

    public void Dispose()
    {
        _context.Dispose();
    }
}