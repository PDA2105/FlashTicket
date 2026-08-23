namespace FlashTicket.Application.Exceptions;

/// <summary>
/// Ném ra khi người dùng không có quyền thực hiện thao tác (HTTP 403 Forbidden).
/// </summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message)
        : base(message)
    {
    }
}
