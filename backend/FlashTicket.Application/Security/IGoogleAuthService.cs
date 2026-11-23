using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Security;

public interface IGoogleAuthService
{
    Task<GoogleUserInfoDto> ValidateGoogleTokenAsync(string idToken, CancellationToken cancellationToken = default);
}
