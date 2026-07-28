using AutoMapper;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.Application.Mapping;

public class EventMappingProfile : Profile
{
    public EventMappingProfile()
    {
        // Map từ Request DTOs sang Entities (dành cho Create)
        CreateMap<CreateEventRequest, Event>()
            .ForMember(dest => dest.Tickets, opt => opt.MapFrom(src => src.Tickets));
            
        CreateMap<CreateTicketInEventRequest, Ticket>();

        // Map từ Entities sang Response DTOs
        CreateMap<Event, EventResponse>()
            .ForMember(dest => dest.Tickets, opt => opt.MapFrom(src => src.Tickets));
            
        CreateMap<Event, EventSummaryResponse>();
        
        CreateMap<Ticket, TicketResponse>();
    }
}
