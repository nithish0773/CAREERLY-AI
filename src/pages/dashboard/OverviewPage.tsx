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
    },
    {
      label: 'Resume Analysis Score',
      value: `${progress?.resume_score ?? 0}/100`,
      meta: 'ATS-evaluated',
      icon: FileSearch,
    },
    {
      label: 'Total / Verified Skills',
      value: `${progress?.verified_skills_count ?? 0} / ${progress?.total_skills ?? 0}`,
      meta: 'Assessment & project backed',
      icon: Award,
    },
    {
      label: 'Completed Projects',
      value: `${progress?.completed_projects_count ?? 0} / 5`,
      meta: 'Verified submissions',
      icon: FolderGit2,
    },
    {
      label: 'Interview Performance',
      value: `${progress?.interview_avg_score ?? 0}%`,
      meta: 'Mock interview avg',
      icon: MessageSquareCode,
    },
  ];

  return (
    <div className="space-y-6">
      {progressError && (
        <div className="rounded-xl border border-[#EBC1C1] bg-[#FCECEC] px-4 py-2.5 text-xs text-[#8F3232]">
          Could not load live career progress: {progressError}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Welcome back, {displayName}
            </h1>
            <Badge variant="emerald">Live Profile</Badge>
          </div>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            {profile?.branch || 'Update your branch in Profile'} · Preparing for{' '}
            <span className="font-semibold text-[#3B3028] dark:text-white">
              {profile?.target_role || 'Target Role'}
            </span>{' '}
            at{' '}
            <span className="font-semibold text-[#A49B78]">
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
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F3EC] dark:bg-[#382E27] border border-[#DFD5C5] dark:border-white/10">
                  <Icon className="h-4.5 w-4.5 text-[#A49B78]" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#8A7E70]" />
              </div>
              <p className="mt-4 text-xs font-medium text-[#6E6256] dark:text-[#D3C8B8]">
                {kpi.label}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                {kpi.value}
              </p>
              <p className="mt-1 text-[11px] text-[#8A7E70]">{kpi.meta}</p>
            </Card>
          );
        })}
      </div>

      {/* Charts + Upcoming Tasks */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Learning Progress & Readiness Trend
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                5-week sprint progression
              </p>
            </div>
            <Badge variant="amber">Sample Chart</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={LEARNING_PROGRESS_SERIES}>
                <defs>
                  <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A49B78" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#A49B78" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B3028" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3B3028" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                <XAxis dataKey="week" stroke="#6E6256" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6E6256" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#3B3028',
                    border: '1px solid rgba(237,229,216,0.2)',
                    borderRadius: '12px',
                    color: '#EDE5D8',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="readiness"
                  name="Readiness %"
                  stroke="#A49B78"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#readinessGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  stroke="#3B3028"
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
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Upcoming Tasks (Sample)
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                Prioritized actions for this week
              </p>
            </div>
            <Link to="/dashboard/roadmap" className="text-xs font-semibold text-[#8F8663] hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {UPCOMING_TASKS.map((task) => (
              <div
                key={task.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-[#231D18] p-3.5"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8] leading-snug">
                    {task.title}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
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
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Weekly Roadmap Progress (Sample)
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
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
                      <CheckCircle2 className="h-4 w-4 text-[#4E7A58]" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[#A49B78]" />
                    )}
                    <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">
                      Week {wk.week}: {wk.title}
                    </span>
                  </div>
                  <span className="font-mono text-[#6E6256] dark:text-[#D3C8B8]">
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
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8] flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-[#A49B78]" />
                Skill Gap Snapshot (Sample)
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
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
                  <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">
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
                    <span className="font-mono text-[#6E6256] dark:text-[#D3C8B8]">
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
