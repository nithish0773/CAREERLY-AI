import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  glow?: boolean;
}

export function Card({ className, hoverable = false, glow = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-white dark:bg-[#2E2620] p-6 shadow-[0_2px_12px_-4px_rgba(59,48,40,0.06)] transition-all duration-200',
        hoverable &&
          'hover:-translate-y-0.5 hover:border-[#A49B78] hover:shadow-[0_8px_24px_-8px_rgba(59,48,40,0.12)]',
        glow && 'shadow-[0_12px_32px_-12px_rgba(59,48,40,0.14)] border-[#D2C6B2]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
