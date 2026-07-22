using FluentValidation;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Validators;

public class CreateTicketRequestValidator : AbstractValidator<CreateTicketRequest>
{
    public CreateTicketRequestValidator()
    {
        RuleFor(x => x.EventId)
            .NotEmpty().WithMessage("Mã sự kiện (EventId) không được để trống.");

        RuleFor(x => x.TicketType)
            .NotEmpty().WithMessage("Loại vé không được để trống.");

        RuleFor(x => x.Price)
            .GreaterThan(0).WithMessage("Giá vé phải lớn hơn 0 VNĐ.");

        RuleFor(x => x.TotalQuantity)
            .GreaterThan(0).WithMessage("Số lượng vé phát hành phải lớn hơn 0.");
    }
}