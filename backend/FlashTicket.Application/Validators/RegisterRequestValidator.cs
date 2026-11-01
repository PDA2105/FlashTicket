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
            .MinimumLength(8).WithMessage("Mật khẩu phải dài tối thiểu 8 ký tự.")
            .Matches(@"[A-Z]").WithMessage("Mật khẩu phải chứa ít nhất 1 chữ cái in hoa (A-Z).")
            .Matches(@"[a-z]").WithMessage("Mật khẩu phải chứa ít nhất 1 chữ cái thường (a-z).")
            .Matches(@"[0-9]").WithMessage("Mật khẩu phải chứa ít nhất 1 chữ số (0-9).")
            .Matches(@"[\!\@\#\$\%\^\&\*\(\)\_\+\-\=\[\]\{\}\;\:\'\""\\\|\,\<\.\>\/\?\~]").WithMessage("Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên người dùng không được để trống.")
            .MaximumLength(100).WithMessage("Tên không được vượt quá 100 ký tự.");
    }
}
