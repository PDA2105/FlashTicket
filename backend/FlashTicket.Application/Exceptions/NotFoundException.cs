namespace FlashTicket.Application.Exceptions;

/// <summary>
/// Ném ra khi không tìm thấy tài nguyên được yêu cầu.
/// Ví dụ: Tìm vé, tìm sự kiện không thấy → HTTP 404
/// </summary>
public class NotFoundException : Exception
{
    public NotFoundException(string message)
        : base(message)
    {
    }

    public NotFoundException(string name, object key)
        : base($"Entity '{name}' với key '{key}' không tìm thấy.")
    {
    }
}