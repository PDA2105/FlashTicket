using FluentValidation;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Validators;

public class CreateEventRequestValidator : AbstractValidator<CreateEventRequest>
{
    public CreateEventRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Tiêu đề sự kiện không được để trống.")
            .MaximumLength(250).WithMessage("Tiêu đề không được vượt quá 250 ký tự.");

        RuleFor(x => x.Location)
            .NotEmpty().WithMessage("Địa điểm không được để trống.");

        RuleFor(x => x.StartTime)
            .NotEmpty().WithMessage("Thời gian bắt đầu không được để trống.")
            .Must(x => x > DateTime.UtcNow).WithMessage("Thời gian bắt đầu phải lớn hơn thời gian hiện tại.");

        RuleFor(x => x.EndTime)
            .NotEmpty().WithMessage("Thời gian kết thúc không được để trống.")
            .GreaterThan(x => x.StartTime).WithMessage("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.");
    }
}