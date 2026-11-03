using System;
using FluentValidation;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.Application.Validators.Events;

public class UpdateEventRequestValidator : AbstractValidator<UpdateEventRequest>
{
    public UpdateEventRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Tiêu đề sự kiện không được để trống.")
            .MaximumLength(250).WithMessage("Tiêu đề không được vượt quá 250 ký tự.");

        RuleFor(x => x.Location)
            .NotEmpty().WithMessage("Địa điểm diễn ra không được để trống.")
            .MaximumLength(500).WithMessage("Địa điểm không được vượt quá 500 ký tự.");

        RuleFor(x => x.Description)
            .MaximumLength(1000).WithMessage("Mô tả không được vượt quá 1000 ký tự.");

        RuleFor(x => x.StartTime)
            .NotEmpty().WithMessage("Thời gian bắt đầu không được để trống.");

        RuleFor(x => x.EndTime)
            .NotEmpty().WithMessage("Thời gian kết thúc không được để trống.")
            .GreaterThan(x => x.StartTime).WithMessage("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.");

        When(x => x.Tickets != null, () =>
        {
            RuleForEach(x => x.Tickets).ChildRules(ticket =>
            {
                ticket.RuleFor(t => t.Price).GreaterThanOrEqualTo(0).WithMessage("Đơn giá vé không được nhỏ hơn 0.");
            });
        });
    }
}
