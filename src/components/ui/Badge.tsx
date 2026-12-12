import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'purple' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'neutral';
}

export function Badge({ className, variant = 'neutral', children, ...props }: BadgeProps) {
  const styles = {
    purple: 'bg-purple-500/12 text-purple-600 dark:text-purple-300 border-purple-500/25',
    blue: 'bg-blue-500/12 text-blue-600 dark:text-blue-300 border-blue-500/25',
    cyan: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 border-cyan-500/25',
    emerald: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
    amber: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/25',
    rose: 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25',
    neutral: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
