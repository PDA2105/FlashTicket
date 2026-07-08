using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Repositories;

/// <summary>
/// Hiện thực các phương thức CRUD cho Event.
/// </summary>
public class EventRepository : GenericRepository<Event>, IEventRepository
{
    public EventRepository(FlashTicketDbContext context) : base(context)
    {
        // Thêm các phương thức đặc thù cho Event tại đây khi có yêu cầu nghiệp vụ
    }
}