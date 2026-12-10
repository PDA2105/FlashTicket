using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    public const string RefreshTokenCookieName = "flashticket_refresh_token";
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken)
    {
        var result = await _authService.RegisterAsync(request, cancellationToken);
        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var session = await _authService.LoginAsync(request, cancellationToken);
        AppendRefreshTokenCookie(session.RefreshToken, session.RefreshTokenExpiresAtUtc);
        return Ok(session.Response);
    }

    [HttpPost("google-login")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request, CancellationToken cancellationToken)
    {
        var session = await _authService.GoogleLoginAsync(request, cancellationToken);
        AppendRefreshTokenCookie(session.RefreshToken, session.RefreshTokenExpiresAtUtc);
        return Ok(session.Response);
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(CancellationToken cancellationToken)
    {
        Request.Cookies.TryGetValue(RefreshTokenCookieName, out var rawRefreshToken);

        try
        {
            var session = await _authService.RefreshTokenAsync(rawRefreshToken, cancellationToken);
            AppendRefreshTokenCookie(session.RefreshToken, session.RefreshTokenExpiresAtUtc);
            return Ok(session.Response);
        }
        catch
        {
            ClearRefreshTokenCookie();
            throw;
        }
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        if (Request.Cookies.TryGetValue(RefreshTokenCookieName, out var rawRefreshToken))
        {
            await _authService.RevokeRefreshTokenAsync(rawRefreshToken, cancellationToken);
        }

        ClearRefreshTokenCookie();
        return Ok(new MessageResponse("Đăng xuất thành công!"));
    }

    [Authorize]
    [HttpPost("revoke-all")]
    public async Task<IActionResult> RevokeAllSessions(CancellationToken cancellationToken)
    {
        var rawUserId = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(rawUserId, out var userId))
        {
            return Unauthorized(new MessageResponse("Không xác định được danh tính người dùng."));
        }

        await _authService.RevokeAllUserSessionsAsync(userId, cancellationToken);
        ClearRefreshTokenCookie();
        return Ok(new MessageResponse("Đã thu hồi toàn bộ phiên đăng nhập trên mọi thiết bị."));
    }

    [HttpPost("forgot-password/send-otp")]
    public async Task<IActionResult> SendOtp([FromBody] SendOtpRequest request, CancellationToken cancellationToken)
    {
        var result = await _authService.SendOtpAsync(request, cancellationToken);
        return Ok(result);
    }

    [HttpPost("forgot-password/verify-otp")]
    public async Task<IActionResult> VerifyOtp([FromBody] VerifyOtpRequest request, CancellationToken cancellationToken)
    {
        var result = await _authService.VerifyOtpAsync(request, cancellationToken);
        return Ok(result);
    }

    [HttpPost("forgot-password/reset-password")]
    public async Task<IActionResult> ResetPasswordWithToken(
        [FromBody] ResetPasswordWithTokenRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.ResetPasswordWithTokenAsync(request, cancellationToken);
        ClearRefreshTokenCookie();
        return Ok(result);
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        var result = await _authService.SendOtpAsync(new SendOtpRequest(request.Email), cancellationToken);
        return Ok(result);
    }

    private void AppendRefreshTokenCookie(string refreshToken, DateTime expiresAtUtc)
    {
        Response.Cookies.Append(RefreshTokenCookieName, refreshToken, BuildCookieOptions(expiresAtUtc));
    }

    private void ClearRefreshTokenCookie()
    {
        Response.Cookies.Delete(RefreshTokenCookieName, BuildCookieOptions(DateTime.UtcNow.AddDays(-1)));
    }

    private CookieOptions BuildCookieOptions(DateTime expiresAtUtc)
    {
        var host = Request.Host.Host;
        var isLocalPlainHttp = !Request.IsHttps &&
            (string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase) ||
             string.Equals(host, "127.0.0.1", StringComparison.OrdinalIgnoreCase));

        return new CookieOptions
        {
            HttpOnly = true,
            Secure = !isLocalPlainHttp,
            SameSite = SameSiteMode.Strict,
            Path = "/api/auth",
            Expires = new DateTimeOffset(DateTime.SpecifyKind(expiresAtUtc, DateTimeKind.Utc))
        };
    }
}
