import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-white dark:bg-[#2E2620] text-[#3B3028] dark:text-[#EDE5D8] hover:bg-[#F7F3EC] dark:hover:bg-[#382E27] transition-colors cursor-pointer',
        className
      )}
    >
      {theme === 'dark' ? <Sun className="h-4 w-4 text-[#A49B78]" /> : <Moon className="h-4 w-4 text-[#3B3028]" />}
    </button>
  );
}
