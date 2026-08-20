namespace FlashTicket.Application.DTOs;

public record RegisterRequest(string Name, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record AuthResponse(Guid Id, string Name, string Email, string Role, string Token);
public record UserDto(Guid Id, string Name, string Email, string Role);