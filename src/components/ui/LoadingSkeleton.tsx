import { cn } from '../../utils/cn';

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-[#DFD5C5]/60 dark:bg-white/10',
        className
      )}
    />
  );
}

export function AILoadingPulse({ label = 'AI Engine Processing...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#A49B78]/25" />
        <span className="absolute inset-1.5 animate-spin rounded-full border-2 border-[#DFD5C5] border-t-[#A49B78]" />
        <span className="h-3.5 w-3.5 rounded-full bg-[#3B3028] dark:bg-[#A49B78]" />
      </div>
      <p className="text-sm font-medium text-[#6E6256] dark:text-[#D3C8B8]">{label}</p>
    </div>
  );
}
