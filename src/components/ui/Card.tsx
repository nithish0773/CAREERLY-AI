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
        'rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111827] p-6 transition-all duration-300',
        hoverable &&
          'hover:-translate-y-0.5 hover:border-purple-500/40 dark:hover:border-purple-400/30 hover:shadow-xl hover:shadow-purple-500/[0.06]',
        glow && 'shadow-[0_0_40px_-12px_rgba(139,92,246,0.22)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
