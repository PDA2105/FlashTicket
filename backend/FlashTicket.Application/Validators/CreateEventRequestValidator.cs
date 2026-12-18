using System;
using FluentValidation;
using FlashTicket.Application.DTOs.Events;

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
            .Must(x => (x.Kind == DateTimeKind.Local ? x.ToUniversalTime() : x) > DateTime.UtcNow)
            .WithMessage("Thời gian bắt đầu phải lớn hơn thời gian hiện tại.");

        RuleFor(x => x.EndTime)
            .NotEmpty().WithMessage("Thời gian kết thúc không được để trống.")
            .GreaterThan(x => x.StartTime).WithMessage("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu.");

        RuleFor(x => x.Tickets)
            .NotEmpty().WithMessage("Phải khởi tạo ít nhất một hạng vé cho sự kiện.");

        RuleForEach(x => x.Tickets).ChildRules(ticket =>
        {
            ticket.RuleFor(t => t.TicketType)
                .NotEmpty().WithMessage("Loại vé không được để trống.");

            ticket.RuleFor(t => t.Price)
                .GreaterThan(0).WithMessage("Giá vé phải lớn hơn 0 VNĐ.");

            ticket.RuleFor(t => t.TotalQuantity)
                .GreaterThan(0).WithMessage("Số lượng vé phát hành phải lớn hơn 0.");
        });
    }
}
