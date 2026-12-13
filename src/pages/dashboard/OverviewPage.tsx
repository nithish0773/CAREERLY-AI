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
import type {
  AssessmentAttemptRow,
  CareerProgressRow,
  LearningRoadmapRow,
  RoadmapTaskRow,
  SkillRow,
} from '../../types/database';

export function OverviewPage() {
  const { user, profile } = useAuth();
  const [progress, setProgress] = useState<CareerProgressRow | null>(null);
  const [roadmap, setRoadmap] = useState<LearningRoadmapRow | null>(null);
  const [tasks, setTasks] = useState<RoadmapTaskRow[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttemptRow[]>([]);
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [progressError, setProgressError] = useState('');

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;

    Promise.all([
      supabase.from('career_progress').select('*').eq('user_id', user.id).maybeSingle(),
      supabase
        .from('learning_roadmaps')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('roadmap_tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('week_number', { ascending: true }),
      supabase
        .from('assessment_attempts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('skills')
        .select('*')
        .eq('user_id', user.id)
        .order('proficiency', { ascending: false })
        .limit(5),
    ]).then(([progRes, rmRes, tkRes, atRes, skRes]) => {
      if (!active) return;
      if (progRes.error) {
        setProgressError(progRes.error.message);
      } else {
        setProgressError('');
        if (progRes.data) setProgress(progRes.data as CareerProgressRow);
      }
      if (rmRes.data) setRoadmap(rmRes.data as LearningRoadmapRow);
      setTasks((tkRes.data as RoadmapTaskRow[]) ?? []);
      setAttempts((atRes.data as AssessmentAttemptRow[]) ?? []);
      setSkills((skRes.data as SkillRow[]) ?? []);
    });

    return () => {
      active = false;
    };
  }, [user]);

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Student';

  const totalTopics = tasks.length;
  const completedTopics = tasks.filter((t) => t.is_completed).length;
  const pendingTopics = Math.max(0, totalTopics - completedTopics);
  const roadmapPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const currentReadiness = progress?.career_readiness_score ?? 0;
  const previousReadiness = progress?.previous_readiness_score ?? 0;
  const readinessDelta = currentReadiness - previousReadiness;

  const historySeries = (progress?.readiness_history ?? []).map((item, idx) => ({
    label: item.label || `S${idx + 1}`,
    readiness: item.score,
    assessment: attempts[idx]?.score ?? null,
  }));

  const pendingTasksList = tasks.filter((t) => !t.is_completed).slice(0, 4);

  const weeklyRows = [1, 2, 3, 4, 5].map((wk) => {
    const wkTasks = tasks.filter((t) => t.week_number === wk);
    const wkDone = wkTasks.filter((t) => t.is_completed).length;
    const wkPct = wkTasks.length > 0 ? Math.round((wkDone / wkTasks.length) * 100) : 0;
    const isCompleted = roadmap?.completed_weeks?.includes(wk) ?? false;
    const isUnlocked = roadmap?.is_completed || wk === (roadmap?.unlocked_week ?? 1);
    return { week: wk, progress: wkPct, isCompleted, isUnlocked };
  });

  const kpis = [
    {
      label: 'Career Readiness Score',
      value: `${currentReadiness}%`,
      meta:
        readinessDelta >= 0
          ? `+${readinessDelta}% vs previous`
          : `${readinessDelta}% vs previous`,
      icon: Target,
    },
    {
      label: 'Resume Analysis Score',
      value: `${progress?.resume_score ?? 0}/100`,
      meta: 'ATS-evaluated',
      icon: FileSearch,
    },
    {
      label: 'Verified / Total Skills',
      value: `${progress?.verified_skills_count ?? 0} / ${progress?.total_skills ?? skills.length}`,
      meta: `${attempts.length} assessments graded`,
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
            <Badge variant="emerald">Live Telemetry</Badge>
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
          <Link to="/dashboard/skill-gap">
            <Button variant="outline" size="sm">
              <Layers className="h-4 w-4" />
              Skill Gap Analysis
            </Button>
          </Link>
          <Link to="/dashboard/roadmap">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              Open 5-Week Roadmap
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

      {/* Learning Progress Summary + Readiness Trend Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Learning Progress & Readiness Trend
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                Topics: {completedTopics}/{totalTopics} completed · Pending: {pendingTopics} ·
                Assessments: {attempts.length} · Roadmap: {roadmapPct}%
              </p>
            </div>
            <Badge variant={currentReadiness > 0 ? 'emerald' : 'neutral'}>
              {currentReadiness > 0 ? 'Live Data' : 'Zero Progress'}
            </Badge>
          </div>

          {historySeries.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historySeries}>
                  <defs>
                    <linearGradient id="readinessGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A49B78" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#A49B78" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                  <XAxis dataKey="label" stroke="#6E6256" fontSize={12} tickLine={false} axisLine={false} />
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
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#DFD5C5] dark:border-white/10 p-8 text-center">
              <p className="text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                No readiness history yet
              </p>
              <p className="mt-1 text-xs text-[#6E6256] dark:text-[#D3C8B8] max-w-sm">
                Complete Skill Gap Analysis, daily roadmap classes, or weekly assessments to track
                your readiness progression over time.
              </p>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Pending Daily Classes
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                Next lessons from your active roadmap
              </p>
            </div>
            <Link to="/dashboard/roadmap" className="text-xs font-semibold text-[#8F8663] hover:underline">
              View all
            </Link>
          </div>

          {pendingTasksList.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#DFD5C5] dark:border-white/10 p-6 text-center">
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                {roadmap
                  ? 'All current roadmap classes are completed!'
                  : 'Complete Skill Gap Analysis to unlock Week 1 daily classes.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {pendingTasksList.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-[#231D18] p-3.5"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8] leading-snug">
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                      <span>Week {task.week_number}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {task.day_label}
                      </span>
                    </div>
                  </div>
                  <Badge variant="amber">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Weekly Roadmap Progress + Live Skills Snapshot */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Weekly Roadmap Progress
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                {roadmap ? roadmap.title : '5-week progressive learning sprint'}
              </p>
            </div>
            <Link to="/dashboard/roadmap">
              <Button variant="ghost" size="sm">
                Open Roadmap
              </Button>
            </Link>
          </div>

          {!roadmap ? (
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
              No roadmap generated yet. Run Skill Gap Analysis first, then unlock Week 1.
            </p>
          ) : (
            <div className="space-y-4">
              {weeklyRows.map((wk) => (
                <div key={wk.week} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {wk.isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-[#4E7A58]" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-[#A49B78]" />
                      )}
                      <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">
                        Week {wk.week} {wk.isCompleted ? '(Completed)' : wk.isUnlocked ? '(Active)' : '(Locked)'}
                      </span>
                    </div>
                    <span className="font-mono text-[#6E6256] dark:text-[#D3C8B8]">
                      {wk.progress}%
                    </span>
                  </div>
                  <ProgressBar
                    value={wk.progress}
                    color={wk.isCompleted ? 'emerald' : 'purple'}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8] flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-[#A49B78]" />
                Tracked Skills Snapshot
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                Live skills from your resume & assessments
              </p>
            </div>
            <Link to="/dashboard/skills">
              <Button variant="ghost" size="sm">
                All Skills
              </Button>
            </Link>
          </div>

          {skills.length === 0 ? (
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
              No skills recorded yet. Analyze your resume or complete a weekly assessment to build
              your skill profile.
            </p>
          ) : (
            <div className="space-y-4">
              {skills.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          item.category === 'strong'
                            ? 'emerald'
                            : item.category === 'basic'
                              ? 'amber'
                              : 'rose'
                        }
                      >
                        {item.category}
                      </Badge>
                      <span className="font-mono text-[#6E6256] dark:text-[#D3C8B8]">
                        {item.proficiency}%
                      </span>
                    </div>
                  </div>
                  <ProgressBar
                    value={item.proficiency}
                    color={
                      item.category === 'strong'
                        ? 'emerald'
                        : item.category === 'basic'
                          ? 'blue'
                          : 'purple'
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
