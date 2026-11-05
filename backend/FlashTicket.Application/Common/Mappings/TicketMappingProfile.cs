using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Application.DTOs.Tickets;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class TicketMappingProfile : Profile
{
    public TicketMappingProfile()
    {
        CreateMap<Ticket, TicketTypeResponse>();
        CreateMap<Ticket, TicketResponse>();

        CreateMap<CreateTicketRequest, Ticket>()
            .ForMember(dest => dest.AvailableQuantity, opt => opt.MapFrom(src => src.TotalQuantity));

        CreateMap<TicketItem, TicketItemResponse>()
            .ForMember(dest => dest.OwnerId, opt => opt.MapFrom(src => src.UserId))
            .ForMember(dest => dest.OwnerName, opt => opt.MapFrom(src => src.User != null ? src.User.Name : string.Empty))
            .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.Ticket != null ? src.Ticket.TicketType : string.Empty))
            .ForMember(dest => dest.Price, opt => opt.MapFrom(src => src.Ticket != null ? src.Ticket.Price : 0))
            .ForMember(dest => dest.EventTitle, opt => opt.MapFrom(src => src.Ticket != null && src.Ticket.Event != null ? src.Ticket.Event.Title : string.Empty))
            .ForMember(dest => dest.EventLocation, opt => opt.MapFrom(src => src.Ticket != null && src.Ticket.Event != null ? src.Ticket.Event.Location : string.Empty))
            .ForMember(dest => dest.EventStartTime, opt => opt.MapFrom(src => src.Ticket != null && src.Ticket.Event != null ? src.Ticket.Event.StartTime : (DateTime?)null))
            .ForMember(dest => dest.EventEndTime, opt => opt.MapFrom(src => src.Ticket != null && src.Ticket.Event != null ? src.Ticket.Event.EndTime : (DateTime?)null));
    }
}
