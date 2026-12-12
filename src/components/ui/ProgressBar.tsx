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
    purple: 'bg-[#A49B78]',
    blue: 'bg-[#7C7253]',
    cyan: 'bg-[#3B3028] dark:bg-[#A49B78]',
    emerald: 'bg-[#4E7A58]',
  };

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#6E6256] dark:text-[#D3C8B8]">
          <span>Progress</span>
          <span className="font-mono text-[#3B3028] dark:text-[#EDE5D8]">{pct}%</span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDE5D8] dark:bg-white/10">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            colors[color],
            barClassName
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
