import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  FileSearch,
  FolderGit2,
  Layers,
  MessageSquareCode,
  Sparkles,
  Target,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import type { CareerProgressRow } from '../../types/database';
import {
  LEARNING_PROGRESS_SERIES,
  SKILL_GAP_PREVIEW,
  UPCOMING_TASKS,
  WEEKLY_ROADMAP_PREVIEW,
} from '../../data/mockDashboardData';

export function OverviewPage() {
  const { user, profile } = useAuth();
  const [progress, setProgress] = useState<CareerProgressRow | null>(null);
  const [progressError, setProgressError] = useState('');

  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from('career_progress')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          setProgressError(error.message);
          return;
        }
        setProgressError('');
        if (data) setProgress(data as CareerProgressRow);
      });
  }, [user]);

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Student';

  const kpis = [
    {
      label: 'Career Readiness Score',
      value: `${progress?.career_readiness_score ?? 0}%`,
      meta: 'Target: 85%+',
      icon: Target,
      accent: 'text-[#8B5CF6]',
      bg: 'bg-purple-500/12',
    },
    {
      label: 'Resume Analysis Score',
      value: `${progress?.resume_score ?? 0}/100`,
      meta: 'Upload resume in Phase 3',
      icon: FileSearch,
      accent: 'text-[#3B82F6]',
      bg: 'bg-blue-500/12',
    },
    {
      label: 'Total / Verified Skills',
      value: `${progress?.verified_skills_count ?? 0} / ${progress?.total_skills ?? 0}`,
      meta: 'Project-verified',
      icon: Award,
      accent: 'text-[#22D3EE]',
      bg: 'bg-cyan-500/12',
    },
    {
      label: 'Completed Projects',
      value: `${progress?.completed_projects_count ?? 0} / 5`,
      meta: 'Verified submissions',
      icon: FolderGit2,
      accent: 'text-emerald-400',
      bg: 'bg-emerald-500/12',
    },
    {
      label: 'Interview Performance',
      value: `${progress?.interview_avg_score ?? 0}%`,
      meta: 'Mock interview avg',
      icon: MessageSquareCode,
      accent: 'text-amber-400',
      bg: 'bg-amber-500/12',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      {progressError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
          Could not load live career progress: {progressError}
        </div>
      )}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Welcome back, {displayName}
            </h1>
            <Badge variant="emerald">Live Profile</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {profile?.branch || 'Update your branch in Profile'} · Preparing for{' '}
            <span className="font-medium text-slate-900 dark:text-slate-200">
              {profile?.target_role || 'Target Role'}
            </span>{' '}
            at{' '}
            <span className="font-medium text-[#22D3EE]">
              {profile?.target_company || 'Target Company'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/dashboard/resume-analyzer">
            <Button variant="outline" size="sm">
              <FileSearch className="h-4 w-4" />
              Analyze Resume
            </Button>
          </Link>
          <Link to="/dashboard/mock-interview">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              Start Mock Interview
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} hoverable className="p-5">
              <div className="flex items-center justify-between">
                <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${kpi.bg}`}>
                  <Icon className={`h-4.5 w-4.5 ${kpi.accent}`} />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                {kpi.label}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {kpi.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{kpi.meta}</p>
            </Card>
          );
        })}
      </div>

      {/* Charts + Upcoming Tasks */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Learning Progress & Readiness Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sample 5-week sprint chart preview (live task data connects in Phase 5)
              </p>
            </div>
            <Badge variant="amber">Sample Chart</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={LEARNING_PROGRESS_SERIES}>
                <defs>
                  <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="readiness"
                  name="Readiness %"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#readinessGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#tasksGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Upcoming Tasks (Sample)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Prioritized actions for this week
              </p>
            </div>
            <Link to="/dashboard/roadmap" className="text-xs font-medium text-[#8B5CF6] hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {UPCOMING_TASKS.map((task) => (
              <div
                key={task.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] p-3.5"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                    {task.title}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{task.module}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {task.due}
                    </span>
                  </div>
                </div>
                <Badge
                  variant={
                    task.priority === 'High'
                      ? 'rose'
                      : task.priority === 'Medium'
                        ? 'amber'
                        : 'neutral'
                  }
                >
                  {task.priority}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Weekly Roadmap Progress + Skill Gap Snapshot */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Weekly Roadmap Progress (Sample)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                5-week personalized learning sprint
              </p>
            </div>
            <Link to="/dashboard/roadmap">
              <Button variant="ghost" size="sm">
                Open Roadmap
              </Button>
            </Link>
          </div>

          <div className="space-y-4">
            {WEEKLY_ROADMAP_PREVIEW.map((wk) => (
              <div key={wk.week} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {wk.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
                    )}
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Week {wk.week}: {wk.title}
                    </span>
                  </div>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {wk.progress}%
                  </span>
                </div>
                <ProgressBar
                  value={wk.progress}
                  color={wk.status === 'completed' ? 'emerald' : 'purple'}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-[#22D3EE]" />
                Skill Gap Snapshot (Sample)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current proficiency vs {profile?.target_role || 'Target Role'}
              </p>
            </div>
            <Link to="/dashboard/skill-gap">
              <Button variant="ghost" size="sm">
                Full Analysis
              </Button>
            </Link>
          </div>

          <div className="space-y-4">
            {SKILL_GAP_PREVIEW.map((item) => (
              <div key={item.skill} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {item.skill}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.status === 'Strong'
                          ? 'emerald'
                          : item.status === 'Basic'
                            ? 'amber'
                            : 'rose'
                      }
                    >
                      {item.status}
                    </Badge>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {item.current}% / {item.required}%
                    </span>
                  </div>
                </div>
                <ProgressBar
                  value={item.current}
                  color={
                    item.status === 'Strong'
                      ? 'emerald'
                      : item.status === 'Basic'
                        ? 'blue'
                        : 'purple'
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
