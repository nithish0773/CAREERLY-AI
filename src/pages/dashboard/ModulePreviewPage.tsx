import { Link } from 'react-router-dom';
import { ArrowLeft, Layers, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

interface ModulePreviewPageProps {
  title: string;
  phase: string;
  description: string;
  highlights: string[];
}

export function ModulePreviewPage({
  title,
  phase,
  description,
  highlights,
}: ModulePreviewPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="purple" className="mb-2">
            {phase} · Scheduled Module
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {description}
          </p>
        </div>

        <Link to="/dashboard">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Button>
        </Link>
      </div>

      <Card glow className="p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6]/20 to-[#22D3EE]/20 border border-purple-500/25">
            <Sparkles className="h-6 w-6 text-[#8B5CF6] dark:text-[#22D3EE]" />
          </div>
          <div className="space-y-4 flex-1">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Module Blueprint Ready
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                This route is wired into the Phase 1 navigation shell and will be implemented with
                live Supabase persistence and Gemini AI integration in{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{phase}</span>.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {highlights.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/[0.07] bg-slate-50 dark:bg-white/[0.02] px-4 py-3 text-sm text-slate-700 dark:text-slate-300"
                >
                  <Layers className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
