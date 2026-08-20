using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Common.Mappings;

public class AuthMappingProfile : Profile
{
    public AuthMappingProfile()
    {
        CreateMap<User, UserDto>();
        CreateMap<User, AuthResponse>();
    }
}
