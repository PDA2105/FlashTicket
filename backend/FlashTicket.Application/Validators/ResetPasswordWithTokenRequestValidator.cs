using FluentValidation;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Validators;

public class ResetPasswordWithTokenRequestValidator : AbstractValidator<ResetPasswordWithTokenRequest>
{
    public ResetPasswordWithTokenRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email không được để trống.")
            .EmailAddress().WithMessage("Email không đúng định dạng.");

        RuleFor(x => x.ResetToken)
            .NotEmpty().WithMessage("Mã phiên bảo mật (Token) không hợp lệ hoặc đã hết hạn.");

        RuleFor(x => x.NewPassword)
            .NotEmpty().WithMessage("Mật khẩu mới không được để trống.")
            .MinimumLength(8).WithMessage("Mật khẩu mới phải dài tối thiểu 8 ký tự.")
            .Matches(@"[A-Z]").WithMessage("Mật khẩu mới phải chứa ít nhất 1 chữ cái in hoa (A-Z).")
            .Matches(@"[a-z]").WithMessage("Mật khẩu mới phải chứa ít nhất 1 chữ cái thường (a-z).")
            .Matches(@"[0-9]").WithMessage("Mật khẩu mới phải chứa ít nhất 1 chữ số (0-9).")
            .Matches(@"[\!\@\#\$\%\^\&\*\(\)\_\+\-\=\[\]\{\}\;\:\'\""\\\|\,\<\.\>\/\?\~]").WithMessage("Mật khẩu mới phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).");
    }
}

