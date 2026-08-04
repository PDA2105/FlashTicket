using AutoMapper;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.DTOs.Orders;

namespace FlashTicket.Application.Mapping;

public class OrderMappingProfile : Profile
{
    public OrderMappingProfile()
    {
        // Map từ Order Entity sang OrderResponse DTO
        CreateMap<Order, OrderResponse>()
            .ForMember(dest => dest.OrderId, opt => opt.MapFrom(src => src.Id))
            .ForMember(dest => dest.Details, opt => opt.MapFrom(src => src.OrderDetails));

        // Map từ OrderDetail Entity sang OrderItemResponse DTO
        CreateMap<OrderDetail, OrderItemResponse>()
            .ForMember(dest => dest.TicketTypeId, opt => opt.MapFrom(src => src.TicketId))
            .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.Ticket != null ? src.Ticket.TicketType : string.Empty));
    }
}
