using System;
using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.DTOs.Payments;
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
            .ForMember(dest => dest.PaymentTransactionId, opt => opt.MapFrom(src => src.PaymentTransactionId))
            .ForMember(dest => dest.PaidAt, opt => opt.MapFrom(src => src.PaidAt))
            .ForMember(dest => dest.CreatedAt, opt => opt.MapFrom(src => DateTime.SpecifyKind(src.CreatedAt, DateTimeKind.Utc)))
            .ForMember(dest => dest.Details, opt => opt.MapFrom(src => src.OrderDetails))
            .ForMember(dest => dest.IssuedTickets, opt => opt.MapFrom(src => src.IssuedTickets));

        // Map từ OrderDetail Entity sang OrderItemResponse DTO
        CreateMap<OrderDetail, OrderItemResponse>()
            .ForMember(dest => dest.TicketTypeId, opt => opt.MapFrom(src => src.TicketId))
            .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.Ticket != null ? src.Ticket.TicketType : string.Empty));

        // Map từ IssuedTicket sang IssuedTicketResponse DTO
        CreateMap<IssuedTicket, IssuedTicketResponse>()
            .ForMember(dest => dest.TicketTypeName, opt => opt.MapFrom(src => src.TicketType != null ? src.TicketType.TicketType : string.Empty))
            .ForMember(dest => dest.Price, opt => opt.MapFrom(src => src.TicketType != null ? src.TicketType.Price : 0))
            .ForMember(dest => dest.EventName, opt => opt.MapFrom(src => src.TicketType != null && src.TicketType.Event != null ? src.TicketType.Event.Title : string.Empty))
            .ForMember(dest => dest.EventLocation, opt => opt.MapFrom(src => src.TicketType != null && src.TicketType.Event != null ? src.TicketType.Event.Location : string.Empty))
            .ForMember(dest => dest.EventDate, opt => opt.MapFrom(src => src.TicketType != null && src.TicketType.Event != null ? src.TicketType.Event.StartTime : DateTime.MinValue));
    }
}
