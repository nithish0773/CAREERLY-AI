import { cn } from '../../utils/cn';

interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  barClassName?: string;
  showLabel?: boolean;
  color?: 'purple' | 'blue' | 'cyan' | 'emerald';
}

export function ProgressBar({
  value,
  max = 100,
  className,
  barClassName,
  showLabel = false,
  color = 'purple',
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));

  const colors = {
    purple: 'from-[#8B5CF6] to-[#3B82F6]',
    blue: 'from-[#3B82F6] to-[#22D3EE]',
    cyan: 'from-[#22D3EE] to-emerald-400',
    emerald: 'from-emerald-500 to-teal-400',
  };

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>Progress</span>
          <span className="font-mono text-slate-800 dark:text-slate-200">{pct}%</span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]">
        <div
          className={cn(
            'h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out',
            colors[color],
            barClassName
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
