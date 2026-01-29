import * as React from 'react';
import { cn } from '@/lib/utils';

interface PhoneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, value, onChange, error, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Only allow digits, max 8 characters for Togo numbers
      const cleaned = e.target.value.replace(/\D/g, '').slice(0, 8);
      onChange(cleaned);
    };

    const formatDisplay = (val: string) => {
      // Format as XX XX XX XX
      const groups = val.match(/.{1,2}/g) || [];
      return groups.join(' ');
    };

    return (
      <div className="space-y-1">
        <div className={cn(
          "phone-input",
          error && "border-destructive",
          className
        )}>
          <div className="flex items-center gap-2 text-muted-foreground shrink-0">
            <span className="text-lg">🇹🇬</span>
            <span className="font-medium">+228</span>
          </div>
          <div className="h-6 w-px bg-border" />
          <input
            ref={ref}
            type="tel"
            inputMode="numeric"
            value={formatDisplay(value)}
            onChange={handleChange}
            className="flex-1 bg-transparent outline-none text-foreground font-medium placeholder:text-muted-foreground"
            placeholder="90 12 34 56"
            {...props}
          />
        </div>
        {error && (
          <p className="text-sm text-destructive pl-1">{error}</p>
        )}
      </div>
    );
  }
);

PhoneInput.displayName = 'PhoneInput';
