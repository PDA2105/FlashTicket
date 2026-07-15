using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Security;

public interface IJwtTokenGenerator
{
    string GenerateToken(User user);
}