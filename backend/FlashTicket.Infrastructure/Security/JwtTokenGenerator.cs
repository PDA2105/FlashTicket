using System;
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using FlashTicket.Application.Security;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace FlashTicket.Infrastructure.Security;

public class JwtTokenGenerator : IJwtTokenGenerator
{
    private const double DefaultAccessTokenExpiryMinutes = 15.0;
    private const int DefaultRefreshTokenExpiryDays = 7;

    private readonly IConfiguration _configuration;

    public JwtTokenGenerator(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public string GenerateToken(User user)
    {
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim(ClaimTypes.Name, user.Name),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var secretKey = _configuration["Jwt:Secret"]
            ?? throw new InvalidOperationException("JWT Secret Key chưa được cấu hình.");

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var expiryMinutes = ResolveAccessTokenExpiryMinutes();
        var expires = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: expires,
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public string GenerateRefreshToken()
    {
        var randomBytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(randomBytes)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }

    public int GetRefreshTokenExpiryDays()
    {
        if (int.TryParse(
            _configuration["Jwt:RefreshTokenExpiryDays"],
            NumberStyles.Integer,
            CultureInfo.InvariantCulture,
            out var days) && days > 0)
        {
            return days;
        }

        return DefaultRefreshTokenExpiryDays;
    }

    private double ResolveAccessTokenExpiryMinutes()
    {
        if (double.TryParse(
            _configuration["Jwt:AccessTokenExpiryMinutes"],
            NumberStyles.Any,
            CultureInfo.InvariantCulture,
            out var expiryMinutes) && expiryMinutes > 0)
        {
            return expiryMinutes;
        }

        if (double.TryParse(
            _configuration["Jwt:ExpiryInHours"],
            NumberStyles.Any,
            CultureInfo.InvariantCulture,
            out var expiryHours) && expiryHours > 0)
        {
            return expiryHours * 60.0;
        }

        return DefaultAccessTokenExpiryMinutes;
    }
}
