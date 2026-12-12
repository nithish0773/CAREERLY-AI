import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {}

export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
      <input
        type={showPassword ? 'text' : 'password'}
        className={cn(
          'w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] pl-10 pr-10 py-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8] placeholder:text-[#8A7E70] focus:border-[#A49B78] focus:bg-white dark:focus:bg-[#2E2620] focus:outline-none',
          className
        )}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        aria-pressed={showPassword}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#6E6256] hover:text-[#3B3028] dark:text-[#A49B78] dark:hover:text-[#EDE5D8] focus:outline-none focus:ring-2 focus:ring-[#A49B78]/50 transition-colors cursor-pointer"
      >
        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
