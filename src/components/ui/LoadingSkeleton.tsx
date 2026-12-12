import { cn } from '../../utils/cn';

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-slate-200/80 dark:bg-white/[0.06]',
        className
      )}
    />
  );
}

export function AILoadingPulse({ label = 'AI Engine Processing...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-purple-500/25" />
        <span className="absolute inset-1.5 animate-spin rounded-full border-2 border-purple-500/30 border-t-[#22D3EE]" />
        <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-tr from-[#8B5CF6] to-[#22D3EE]" />
      </div>
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
    </div>
  );
}
