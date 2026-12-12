import React from 'react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#A49B78]/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

    const variants = {
      primary:
        'bg-[#A49B78] text-white shadow-sm hover:bg-[#8F8663] active:scale-[0.98]',
      secondary:
        'bg-[#3B3028] text-[#EDE5D8] hover:bg-[#4D3F35] dark:bg-[#EDE5D8] dark:text-[#3B3028]',
      outline:
        'border border-[#D5CBB8] dark:border-white/15 bg-white dark:bg-[#2E2620] text-[#3B3028] dark:text-[#EDE5D8] hover:bg-[#F7F3EC] dark:hover:bg-[#382E27]',
      ghost:
        'bg-transparent text-[#6E6256] dark:text-[#D3C8B8] hover:bg-[#3B3028]/5 dark:hover:bg-white/5 hover:text-[#3B3028] dark:hover:text-white',
    };

    const sizes = {
      sm: 'h-9 px-3.5 text-xs',
      md: 'h-10.5 px-5 text-sm',
      lg: 'h-12 px-7 text-base',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
