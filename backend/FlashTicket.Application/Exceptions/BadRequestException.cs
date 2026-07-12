namespace FlashTicket.Application.Exceptions;

/// <summary>
/// Ném ra khi dữ liệu đầu vào không hợp lệ theo nghiệp vụ.
/// Ví dụ: Vé đã hết, ngày đặt vé không hợp lệ → HTTP 400
/// </summary>
public class BadRequestException : Exception
{
    public BadRequestException(string message)
        : base(message)
    {
    }
}