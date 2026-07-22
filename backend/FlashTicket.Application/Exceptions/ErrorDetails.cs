
namespace FlashTicket.Application.Exceptions;

public class ErrorDetails
{
    public int StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;
    public object? Errors { get; set; }

    /// <summary>
    /// Chỉ bật khi môi trường là Development.
    /// TUYỆT ĐỐI không trả về trường này ở Production.
    /// </summary>
    public string? DetailedMessage { get; set; }

    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}