namespace FlashTicket.Application.Security;

public record RegisterRequest(string Name, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record AuthResponse(Guid Id, string Name, string Email, string Role, string Token);