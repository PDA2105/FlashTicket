using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

public interface IEmailService
{
    Task SendOtpEmailAsync(string toEmail, string userName, string otpCode, CancellationToken cancellationToken = default);
}

