import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  leftIcon,
  id,
  className = '',
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-ink mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-ink-muted">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          className={`w-full min-h-[44px] rounded-xl border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-secondary/40 focus:border-secondary transition ${
            leftIcon ? 'pl-10' : ''
          } ${
            error ? 'border-status-danger focus:ring-status-danger/30' : 'border-border'
          } ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-status-danger">{error}</p>}
      {!error && helperText && (
        <p className="mt-1 text-xs text-ink-muted">{helperText}</p>
      )}
    </div>
  );
};
