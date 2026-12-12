import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  requireEmailMatch?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  requireEmailMatch,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('');

  if (!open) return null;

  const canConfirm = !requireEmailMatch || typed.trim() === requireEmailMatch;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B3028]/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#2E2620] p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              destructive ? 'bg-[#FCECEC] text-[#8F3232] dark:bg-rose-500/15 dark:text-rose-300' : 'bg-[#FBF4E4] text-[#7A591B] dark:bg-amber-500/15 dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              {title}
            </h3>
            <p className="mt-1 text-xs text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {requireEmailMatch && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#3B3028] dark:text-[#EDE5D8]">
              Type <span className="font-mono text-[#8F3232] dark:text-rose-300">{requireEmailMatch}</span> to confirm:
            </label>
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 text-xs focus:border-[#A49B78] focus:outline-none"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setTyped('');
              onCancel();
            }}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            isLoading={loading}
            disabled={!canConfirm}
            className={destructive ? 'bg-[#8F3232] hover:bg-[#762626] text-white' : ''}
            onClick={() => {
              setTyped('');
              onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
