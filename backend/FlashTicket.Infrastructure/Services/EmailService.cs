using System;
using System.Net;
using System.Net.Mail;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace FlashTicket.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SendOtpEmailAsync(string toEmail, string userName, string otpCode, CancellationToken cancellationToken = default)
    {
        var smtpHost = _configuration["EmailSettings:SmtpHost"] ?? "smtp.gmail.com";
        var smtpPort = int.TryParse(_configuration["EmailSettings:SmtpPort"], out var port) ? port : 587;
        var senderEmail = _configuration["EmailSettings:SenderEmail"] ?? "no-reply@flashticket.com";
        var senderName = _configuration["EmailSettings:SenderName"] ?? "FlashTicket Security";
        var appPassword = _configuration["EmailSettings:AppPassword"];

        // Luôn ghi log mã OTP ra Terminal/Console để phục vụ test nhanh ngay cả khi chưa gắn App Password
        _logger.LogInformation("==================================================================");
        _logger.LogInformation("📧 [GMAIL OTP DISPATCH] Gửi tới: {Email} | Họ tên: {Name}", toEmail, userName);
        _logger.LogInformation("🔑 MÃ OTP XÁC NHẬN (Hiệu lực 3 phút): >>> {Otp} <<<", otpCode);
        _logger.LogInformation("==================================================================");

        var htmlBody = $@"
<!DOCTYPE html>
<html>
<head>
  <meta charset='utf-8'>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F7F7F7; margin: 0; padding: 24px; }}
    .container {{ max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 8px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }}
    .logo {{ display: inline-block; background: #2DC275; color: #000000; font-weight: 800; font-size: 16px; padding: 6px 12px; border-radius: 6px; margin-bottom: 20px; }}
    h1 {{ font-size: 20px; font-weight: 800; color: #000000; margin: 0 0 12px; }}
    p {{ font-size: 14px; color: #71717A; line-height: 1.6; margin: 0 0 20px; }}
    .otp-box {{ background: #F4F4F5; border: 2px dashed #2DC275; border-radius: 8px; text-align: center; padding: 18px; margin: 24px 0; }}
    .otp-code {{ font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #18181B; }}
    .footer {{ font-size: 12px; color: #A1A1AA; border-top: 1px solid #E4E4E7; padding-top: 16px; margin-top: 24px; }}
  </style>
</head>
<body>
  <div class='container'>
    <div class='logo'>FlashTicket</div>
    <h1>Khôi phục mật khẩu tài khoản</h1>
    <p>Xin chào <strong>{userName}</strong>,</p>
    <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản liên kết với địa chỉ email này. Vui lòng nhập mã OTP xác nhận dưới đây để hoàn tất bước xác thực:</p>
    
    <div class='otp-box'>
      <div class='otp-code'>{otpCode}</div>
    </div>
    
    <p style='color: #DC2626; font-size: 13px;'>⚠️ Mã OTP này có hiệu lực trong vòng <strong>3 phút</strong> và tối đa 3 lần nhập. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>
    <p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email hoặc liên hệ với bộ phận hỗ trợ FlashTicket để bảo vệ tài khoản.</p>
    
    <div class='footer'>
      Email tự động được gửi từ hệ thống bảo mật FlashTicket. Vui lòng không phản hồi thư này.
    </div>
  </div>
</body>
</html>";

        // Nếu đã cấu hình App Password hợp lệ của Gmail, tiến hành gửi thư thực tế qua giao thức SMTP
        if (!string.IsNullOrWhiteSpace(appPassword) && appPassword != "your-16-char-app-password")
        {
            try
            {
                using var client = new SmtpClient(smtpHost, smtpPort)
                {
                    EnableSsl = true,
                    UseDefaultCredentials = false,
                    Credentials = new NetworkCredential(senderEmail, appPassword)
                };

                using var mailMessage = new MailMessage
                {
                    From = new MailAddress(senderEmail, senderName),
                    Subject = $"[{otpCode}] Mã xác thực đặt lại mật khẩu FlashTicket",
                    Body = htmlBody,
                    IsBodyHtml = true
                };
                mailMessage.To.Add(toEmail);

                await client.SendMailAsync(mailMessage, cancellationToken);
                _logger.LogInformation("✅ Email OTP đã được gửi thành công đến Gmail: {Email}", toEmail);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "❌ Gặp lỗi khi gửi email qua Gmail SMTP: {Message}", ex.Message);
                // Không throw exception để không làm crash luồng người dùng; mã vẫn có trong terminal để test
            }
        }
        else
        {
            _logger.LogWarning("⚠️ Chưa cấu hình Gmail AppPassword trong appsettings.json. Vui lòng xem mã OTP trực tiếp từ Terminal log ở trên!");
        }
    }
}

