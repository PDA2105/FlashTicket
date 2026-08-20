using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;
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
    }
}
