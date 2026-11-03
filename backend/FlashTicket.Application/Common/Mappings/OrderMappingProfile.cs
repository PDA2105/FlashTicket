using System;
using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class OrderMappingProfile : Profile
{
    public OrderMappingProfile()
    {
        // Map từ Order Entity sang OrderResponse DTO
        CreateMap<Order, OrderResponse>()
            .ForMember(dest => dest.OrderId, opt => opt.MapFrom(src => src.Id))
            .ForMember(dest => dest.UserId, opt => opt.MapFrom(src => src.UserId))
            .ForMember(dest => dest.UserName, opt => opt.MapFrom(src => src.User != null ? src.User.Name : string.Empty))
            .ForMember(dest => dest.CancelReason, opt => opt.MapFrom(src => src.CancelReason))
            .ForMember(dest => dest.CancelledAt, opt => opt.MapFrom(src => src.CancelledAt))
            .ForMember(dest => dest.CreatedAt, opt => opt.MapFrom(src => DateTime.SpecifyKind(src.CreatedAt, DateTimeKind.Utc)))
            .ForMember(dest => dest.Details, opt => opt.MapFrom(src => src.OrderDetails));

        // Map từ OrderDetail Entity sang OrderItemResponse DTO
        CreateMap<OrderDetail, OrderItemResponse>()
            .ForMember(dest => dest.TicketTypeId, opt => opt.MapFrom(src => src.TicketId))
            .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.Ticket != null ? src.Ticket.TicketType : string.Empty));
    }
}
