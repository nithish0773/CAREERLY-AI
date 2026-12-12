import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'purple' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'neutral';
}

export function Badge({ className, variant = 'neutral', children, ...props }: BadgeProps) {
  const styles = {
    purple: 'bg-[#A49B78]/15 text-[#3B3028] dark:text-[#EDE5D8] border-[#A49B78]/35',
    blue: 'bg-[#F7F3EC] dark:bg-[#382E27] text-[#3B3028] dark:text-[#EDE5D8] border-[#DFD5C5] dark:border-white/15',
    cyan: 'bg-[#A49B78]/20 text-[#3B3028] dark:text-[#EDE5D8] border-[#A49B78]/45',
    emerald: 'bg-[#EAF3EC] dark:bg-emerald-950/40 text-[#2E5A38] dark:text-emerald-300 border-[#B9D8C0] dark:border-emerald-500/30',
    amber: 'bg-[#FBF4E4] dark:bg-amber-950/40 text-[#7A591B] dark:text-amber-300 border-[#E8D4A6] dark:border-amber-500/30',
    rose: 'bg-[#FCECEC] dark:bg-rose-950/40 text-[#8F3232] dark:text-rose-300 border-[#EBC1C1] dark:border-rose-500/30',
    neutral: 'bg-[#F7F3EC] dark:bg-white/5 text-[#6E6256] dark:text-[#D3C8B8] border-[#DFD5C5] dark:border-white/10',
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
