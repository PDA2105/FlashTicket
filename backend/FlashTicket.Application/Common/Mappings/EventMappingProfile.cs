using System.Linq;
using AutoMapper;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class EventMappingProfile : Profile
{
    public EventMappingProfile()
    {
        // Map từ Request DTOs sang Entities (dành cho Create & Update)
        CreateMap<CreateEventRequest, Event>()
            .ForMember(dest => dest.Tickets, opt => opt.MapFrom(src => src.Tickets));

        CreateMap<CreateTicketInEventRequest, Ticket>()
            .ForMember(dest => dest.AvailableQuantity, opt => opt.MapFrom(src => src.TotalQuantity));

        CreateMap<UpdateEventRequest, Event>();

        // Map từ Entities sang Response DTOs
        CreateMap<Event, EventResponse>()
            .ForMember(dest => dest.Tickets, opt => opt.MapFrom(src => src.Tickets));

        CreateMap<Event, EventSummaryResponse>()
            .ForMember(dest => dest.MinPrice, opt => opt.MapFrom(src => 
                src.Tickets.Any() ? src.Tickets.Min(t => (decimal?)t.Price) : 0))
            .ForMember(dest => dest.TotalAvailableTickets, opt => opt.MapFrom(src =>
                src.Tickets.Sum(t => t.AvailableQuantity)))
            .ForMember(dest => dest.TotalTickets, opt => opt.MapFrom(src =>
                src.Tickets.Sum(t => t.TotalQuantity)));

        CreateMap<Ticket, TicketResponse>();
    }
}
