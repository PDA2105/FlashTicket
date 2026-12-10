using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.Security;
using FlashTicket.Application.Services;
using FlashTicket.Domain.Entities;
using FluentValidation;
using FluentValidation.Results;
using Moq;
using Xunit;

namespace FlashTicket.UnitTests.Services;

public class AuthServiceTests
{
    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly Mock<IPasswordHasher> _passwordHasherMock = new();
    private readonly Mock<IJwtTokenGenerator> _jwtTokenGeneratorMock = new();
    private readonly Mock<IEmailService> _emailServiceMock = new();
    private readonly Mock<IGoogleAuthService> _googleAuthServiceMock = new();
    private readonly Mock<IAuthSessionStore> _authSessionStoreMock = new();
    private readonly Mock<IValidator<RegisterRequest>> _registerValidatorMock = new();
    private readonly Mock<IValidator<ResetPasswordWithTokenRequest>> _resetValidatorMock = new();

    private readonly AuthService _sut;

    public AuthServiceTests()
    {
        _unitOfWorkMock.SetupGet(x => x.Users).Returns(_userRepositoryMock.Object);
        _jwtTokenGeneratorMock.Setup(x => x.GetRefreshTokenExpiryDays()).Returns(7);

        _sut = new AuthService(
            _unitOfWorkMock.Object,
            _passwordHasherMock.Object,
            _jwtTokenGeneratorMock.Object,
            _emailServiceMock.Object,
            _googleAuthServiceMock.Object,
            _authSessionStoreMock.Object,
            _registerValidatorMock.Object,
            _resetValidatorMock.Object);
    }

    [Fact]
    public async Task LoginAsync_WithValidCredentials_ShouldReturnShortLivedAccessTokenAndStoreRefreshTokenInRedis()
    {
        // Arrange
        var user = new User
        {
            Id = Guid.NewGuid(),
            Name = "Trần Thị B",
            Email = "b@flashticket.online",
            PasswordHash = "hashed-pwd",
            Role = UserRoles.Customer
        };

        _userRepositoryMock
            .Setup(x => x.FindAsync(It.IsAny<Expression<Func<User, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<User> { user });

        _passwordHasherMock.Setup(x => x.VerifyPassword("Secret@123", "hashed-pwd")).Returns(true);
        _jwtTokenGeneratorMock.Setup(x => x.GenerateToken(user)).Returns("access-jwt-15m");
        _jwtTokenGeneratorMock.Setup(x => x.GenerateRefreshToken()).Returns("refresh-token-7d");

        // Act
        var session = await _sut.LoginAsync(new LoginRequest(user.Email, "Secret@123"), CancellationToken.None);

        // Assert
        Assert.Equal("access-jwt-15m", session.Response.Token);
        Assert.Equal("refresh-token-7d", session.RefreshToken);
        _authSessionStoreMock.Verify(
            x => x.StoreRefreshTokenAsync(
                "refresh-token-7d",
                It.Is<RefreshTokenSessionData>(s => s.UserId == user.Id),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task RefreshTokenAsync_WithValidRefreshToken_ShouldRotateOldTokenAndIssueNewPair()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var user = new User { Id = userId, Name = "User Rotate", Email = "rotate@flashticket.online", Role = UserRoles.Customer };
        var existingSession = new RefreshTokenSessionData(userId, DateTime.UtcNow.AddHours(-1), DateTime.UtcNow.AddDays(6));

        _authSessionStoreMock
            .Setup(x => x.GetRefreshTokenAsync("old-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingSession);

        _userRepositoryMock
            .Setup(x => x.GetByIdAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(user);

        _jwtTokenGeneratorMock.Setup(x => x.GenerateToken(user)).Returns("new-access-jwt-15m");
        _jwtTokenGeneratorMock.Setup(x => x.GenerateRefreshToken()).Returns("rotated-refresh-token");

        // Act
        var rotated = await _sut.RefreshTokenAsync("old-refresh-token", CancellationToken.None);

        // Assert
        Assert.Equal("new-access-jwt-15m", rotated.Response.Token);
        Assert.Equal("rotated-refresh-token", rotated.RefreshToken);
        _authSessionStoreMock.Verify(x => x.RevokeRefreshTokenAsync("old-refresh-token", It.IsAny<CancellationToken>()), Times.Once);
        _authSessionStoreMock.Verify(
            x => x.StoreRefreshTokenAsync("rotated-refresh-token", It.IsAny<RefreshTokenSessionData>(), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task SendOtpAsync_WhenEmailIsInRedisCooldown_ShouldThrowTooManyRequestsException()
    {
        // Arrange
        var email = "user@flashticket.online";
        _userRepositoryMock
            .Setup(x => x.FindAsync(It.IsAny<Expression<Func<User, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<User> { new() { Id = Guid.NewGuid(), Email = email, Name = "User" } });

        _authSessionStoreMock
            .Setup(x => x.IsInOtpCooldownAsync(email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // Act & Assert
        await Assert.ThrowsAsync<TooManyRequestsException>(() =>
            _sut.SendOtpAsync(new SendOtpRequest(email), CancellationToken.None));

        _emailServiceMock.Verify(
            x => x.SendOtpEmailAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task VerifyOtpAsync_OnThirdIncorrectAttempt_ShouldRemoveOtpFromRedisAndReject()
    {
        // Arrange
        var email = "user@flashticket.online";
        var otpSession = new OtpSessionData(Code: "654321", Attempts: 2, ExpiresAtUtc: DateTime.UtcNow.AddMinutes(2));

        _authSessionStoreMock
            .Setup(x => x.GetOtpAsync(email, It.IsAny<CancellationToken>()))
            .ReturnsAsync(otpSession);

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() =>
            _sut.VerifyOtpAsync(new VerifyOtpRequest(email, "000000"), CancellationToken.None));

        _authSessionStoreMock.Verify(x => x.RemoveOtpAsync(email, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ResetPasswordWithTokenAsync_WithValidRedisToken_ShouldUpdatePasswordAndRevokeAllActiveSessions()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var email = "user@flashticket.online";
        var user = new User { Id = userId, Email = email, PasswordHash = "old-hash" };
        var request = new ResetPasswordWithTokenRequest(email, "valid-reset-token", "NewSecure@2026!");

        _resetValidatorMock
            .Setup(x => x.ValidateAsync(request, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ValidationResult());

        _authSessionStoreMock
            .Setup(x => x.GetResetTokenAsync(email, It.IsAny<CancellationToken>()))
            .ReturnsAsync("valid-reset-token");

        _userRepositoryMock
            .Setup(x => x.FindAsync(It.IsAny<Expression<Func<User, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<User> { user });

        _passwordHasherMock.Setup(x => x.HashPassword("NewSecure@2026!")).Returns("new-bcrypt-hash");

        // Act
        var response = await _sut.ResetPasswordWithTokenAsync(request, CancellationToken.None);

        // Assert
        Assert.Equal("new-bcrypt-hash", user.PasswordHash);
        Assert.Contains("thành công", response.Message);
        _authSessionStoreMock.Verify(x => x.RemoveResetTokenAsync(email, It.IsAny<CancellationToken>()), Times.Once);
        _authSessionStoreMock.Verify(x => x.RevokeAllUserRefreshTokensAsync(userId, It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(x => x.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
