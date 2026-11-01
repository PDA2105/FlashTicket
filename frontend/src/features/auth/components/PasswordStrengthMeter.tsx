import React from 'react';
import { Check, X } from 'lucide-react';

export interface PasswordRule {
  id: string;
  label: string;
  validator: (pwd: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'length',
    label: 'Tối thiểu 8 ký tự',
    validator: (pwd: string) => pwd.length >= 8,
  },
  {
    id: 'uppercase',
    label: 'Chứa ít nhất 1 chữ hoa (A-Z)',
    validator: (pwd: string) => /[A-Z]/.test(pwd),
  },
  {
    id: 'lowercase',
    label: 'Chứa ít nhất 1 chữ thường (a-z)',
    validator: (pwd: string) => /[a-z]/.test(pwd),
  },
  {
    id: 'number',
    label: 'Chứa ít nhất 1 chữ số (0-9)',
    validator: (pwd: string) => /[0-9]/.test(pwd),
  },
  {
    id: 'special',
    label: 'Chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*)',
    validator: (pwd: string) => /[\!\@\#\$\%\^\&\*\(\)\_\+\-\=\[\]\{\}\;\:\'\"\\\|\,\<\.\>\/\?\~]/.test(pwd),
  },
];

export const evaluatePassword = (password: string) => {
  const passedRules = PASSWORD_RULES.map((rule) => ({
    ...rule,
    passed: rule.validator(password),
  }));

  const score = passedRules.filter((r) => r.passed).length;
  const isStrong = score === PASSWORD_RULES.length;

  let label = 'Rất yếu';
  let color = '#EF4444'; // Red
  let widthPercent = 20;

  if (score === 0) {
    label = 'Chưa nhập';
    color = '#D1D5DB';
    widthPercent = 0;
  } else if (score <= 2) {
    label = 'Yếu';
    color = '#EF4444';
    widthPercent = 35;
  } else if (score === 3) {
    label = 'Trung bình';
    color = '#F59E0B'; // Amber
    widthPercent = 60;
  } else if (score === 4) {
    label = 'Khá';
    color = '#10B981'; // Green
    widthPercent = 80;
  } else if (score === 5) {
    label = 'Mạnh & An toàn';
    color = '#2DC275'; // Brand Green
    widthPercent = 100;
  }

  return {
    score,
    isStrong,
    label,
    color,
    widthPercent,
    rules: passedRules,
  };
};

interface PasswordStrengthMeterProps {
  password: string;
  showRules?: boolean;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  password,
  showRules = true,
}) => {
  if (!password) return null;

  const evaluation = evaluatePassword(password);

  return (
    <div className="mt-2 space-y-2">
      {/* Progress Bar & Status Text */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-500 font-medium">Độ mạnh mật khẩu:</span>
        <span className="font-semibold" style={{ color: evaluation.color }}>
          {evaluation.label}
        </span>
      </div>

      <div className="h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
        <div
          className="h-full transition-all duration-300 rounded-full"
          style={{
            width: `${evaluation.widthPercent}%`,
            backgroundColor: evaluation.color,
          }}
        />
      </div>

      {/* Checklist tiêu chí */}
      {showRules && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
          {evaluation.rules.map((rule) => (
            <div
              key={rule.id}
              className={`flex items-center gap-1.5 text-xs transition-colors duration-150 ${
                rule.passed ? 'text-[#2DC275] font-medium' : 'text-zinc-400'
              }`}
            >
              {rule.passed ? (
                <Check className="w-3.5 h-3.5 flex-shrink-0" />
              ) : (
                <X className="w-3.5 h-3.5 flex-shrink-0" />
              )}
              <span>{rule.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

