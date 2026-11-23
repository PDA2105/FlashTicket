using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using Microsoft.EntityFrameworkCore.Storage;

namespace FlashTicket.Infrastructure.Repositories;

public class UnitOfWork : IUnitOfWork
{
    private readonly FlashTicketDbContext _context;
    private IDbContextTransaction? _currentTransaction;

    private IEventRepository? _events;
    private ITicketRepository? _tickets;
    private IUserRepository? _users;
    private IOrderRepository? _orders;
    private ITicketItemRepository? _ticketItems;
    private IIssuedTicketRepository? _issuedTickets;
    private ITicketTransferHistoryRepository? _ticketTransferHistories;
    private ITicketResaleRepository? _ticketResales;

    public UnitOfWork(FlashTicketDbContext context)
    {
        _context = context;
    }

    public IEventRepository Events
        => _events ??= new EventRepository(_context);

    public ITicketRepository Tickets
        => _tickets ??= new TicketRepository(_context);

    public IUserRepository Users
        => _users ??= new UserRepository(_context);

    public IOrderRepository Orders
        => _orders ??= new OrderRepository(_context);

    public ITicketItemRepository TicketItems
        => _ticketItems ??= new TicketItemRepository(_context);

    public IIssuedTicketRepository IssuedTickets
        => _issuedTickets ??= new IssuedTicketRepository(_context);

    public ITicketTransferHistoryRepository TicketTransferHistories
        => _ticketTransferHistories ??= new TicketTransferHistoryRepository(_context);

    public ITicketResaleRepository TicketResales
        => _ticketResales ??= new TicketResaleRepository(_context);

    public IDbContextTransaction? CurrentTransaction => _currentTransaction;

    public async Task BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_currentTransaction != null)
        {
            return;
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