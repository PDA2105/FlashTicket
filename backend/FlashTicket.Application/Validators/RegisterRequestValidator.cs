using FluentValidation;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email không được để trống.")
            .EmailAddress().WithMessage("Email không đúng định dạng.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Mật khẩu không được để trống.")
            .MinimumLength(6).WithMessage("Mật khẩu phải dài tối thiểu 6 ký tự.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên người dùng không được để trống.")
            .MaximumLength(100).WithMessage("Tên không được vượt quá 100 ký tự.");
    }
}