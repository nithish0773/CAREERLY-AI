import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Code2,
  ExternalLink,
  FolderGit2,
  Sparkles,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type { LearningRoadmapRow, RoadmapTaskRow, RoadmapWeekRow } from '../../types/database';

export function RoadmapPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [roadmap, setRoadmap] = useState<LearningRoadmapRow | null>(null);
  const [weeks, setWeeks] = useState<RoadmapWeekRow[]>([]);
  const [tasks, setTasks] = useState<RoadmapTaskRow[]>([]);
  const [activeWeek, setActiveWeek] = useState(1);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadRoadmap = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: rm } = await supabase
      .from('learning_roadmaps')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (rm) {
      const roadmapRow = rm as LearningRoadmapRow;
      setRoadmap(roadmapRow);
      const [wkRes, tkRes] = await Promise.all([
        supabase
          .from('roadmap_weeks')
          .select('*')
          .eq('roadmap_id', roadmapRow.id)
          .order('week_number'),
        supabase
          .from('roadmap_tasks')
          .select('*')
          .eq('roadmap_id', roadmapRow.id)
          .order('week_number'),
      ]);
      setWeeks((wkRes.data as RoadmapWeekRow[]) ?? []);
      setTasks((tkRes.data as RoadmapTaskRow[]) ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await invokeCareerAi({
        action: 'generate_roadmap',
        companyName: profile?.target_company || 'Google',
        roleTitle: profile?.target_role || 'Software Engineer',
      });
      showToast('Five-week personalized roadmap generated and saved!');
      await loadRoadmap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleTask = async (task: RoadmapTaskRow) => {
    if (!supabase || !user) return;
    const nextCompleted = !task.is_completed;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, is_completed: nextCompleted } : t))
    );

    const { error } = await supabase
      .from('roadmap_tasks')
      .update({
        is_completed: nextCompleted,
        completed_at: nextCompleted ? new Date().toISOString() : null,
      })
      .eq('id', task.id)
      .eq('user_id', user.id);

    if (error) {
      showToast(error.message, 'error');
      await loadRoadmap();
    }
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.is_completed).length;
  const overallPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const currentWeek = weeks.find((w) => w.week_number === activeWeek) ?? weeks[0];
  const weekTasks = tasks.filter((t) => t.week_number === activeWeek);
  const weekDone = weekTasks.filter((t) => t.is_completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Five-Week Personalized Roadmap
            </h1>
            <Badge variant="emerald">Gemini AI · Persistent</Badge>
          </div>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            {roadmap ? roadmap.title : 'Generate a 5-week sprint tailored to your target role and skill gaps.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {roadmap && (
            <Card className="px-4 py-2 flex items-center gap-3">
              <div>
                <p className="text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">Sprint</p>
                <p className="font-display text-base font-bold text-[#A49B78]">{overallPct}%</p>
              </div>
              <div className="w-24">
                <ProgressBar value={overallPct} color="purple" />
              </div>
            </Card>
          )}
          <Button isLoading={generating} onClick={handleGenerate}>
            <Sparkles className="h-4 w-4" />
            {roadmap ? 'Regenerate Roadmap' : 'Generate 5-Week Roadmap'}
          </Button>
        </div>
      </div>

      {loading || generating ? (
        <AILoadingPulse
          label={generating ? 'Building your personalized 5-week curriculum...' : 'Loading roadmap...'}
        />
      ) : !roadmap || weeks.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">
            No personalized roadmap saved yet
          </p>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] max-w-md mx-auto">
            Click &ldquo;Generate 5-Week Roadmap&rdquo; above or generate one directly from your
            Skill Gap Analysis.
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
            {weeks.map((w) => {
              const wt = tasks.filter((t) => t.week_number === w.week_number);
              const done = wt.filter((t) => t.is_completed).length;
              const pct = wt.length > 0 ? Math.round((done / wt.length) * 100) : 0;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setActiveWeek(w.week_number)}
                  className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    w.week_number === activeWeek
                      ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20'
                      : 'border-[#DFD5C5] dark:border-white/[0.08] bg-[#FFFFFF] dark:bg-[#2E2620] hover:border-[#A49B78]/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-[#A49B78]">
                      Week {w.week_number}
                    </span>
                    <span className="font-mono text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">{pct}%</span>
                  </div>
                  <p className="text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8] line-clamp-1">
                    {w.title}
                  </p>
                </button>
              );
            })}
          </div>

          {currentWeek && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8 space-y-5">
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFD5C5] dark:border-white/10 pb-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                        Week {currentWeek.week_number}: {currentWeek.title}
                      </h2>
                      <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mt-1">
                        Objectives: {(currentWeek.objectives ?? []).join(' · ')}
                      </p>
                    </div>
                    <Badge variant="cyan">
                      {weekDone}/{weekTasks.length} tasks
                    </Badge>
                  </div>

                  {currentWeek.ai_lesson && (
                    <div className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-white/[0.04] p-4 text-xs text-[#3B3028] dark:text-[#EDE5D8] leading-relaxed">
                      <p className="font-semibold text-[#A49B78] mb-1">AI Lesson Overview</p>
                      {currentWeek.ai_lesson}
                    </div>
                  )}

                  {currentWeek.daily_classes?.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                        Daily Learning Classes
                      </h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {currentWeek.daily_classes.map((cls, i) => (
                          <div
                            key={`${cls.day}-${i}`}
                            className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-3 text-xs"
                          >
                            <span className="font-mono text-[11px] text-[#A49B78]">{cls.day}</span>
                            <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8] mt-0.5">
                              {cls.title}
                            </p>
                            <p className="text-[#6E6256] dark:text-[#D3C8B8] mt-0.5">{cls.summary}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                      Practical Tasks & Exercises
                    </h3>
                    {weekTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTask(task)}
                        className="w-full flex items-start gap-3 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/60 dark:bg-white/[0.02] p-3.5 text-left hover:border-[#A49B78] cursor-pointer"
                      >
                        {task.is_completed ? (
                          <CheckCircle2 className="h-5 w-5 text-[#4E7A58] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#8A7E70] shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-xs font-medium ${
                                task.is_completed
                                  ? 'line-through text-[#8A7E70]'
                                  : 'text-[#3B3028] dark:text-[#EDE5D8]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <span className="font-mono text-[11px] text-[#A49B78]">
                              {task.day_label}
                            </span>
                          </div>
                          {task.practical_exercise && (
                            <p className="mt-1 text-[11px] text-[#6E6256] dark:text-[#D3C8B8] flex items-center gap-1.5">
                              <Code2 className="h-3.5 w-3.5" />
                              {task.practical_exercise}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-4 space-y-5">
                <Card>
                  <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-3 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#A49B78]" />
                    Topics & Resources
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#6E6256] dark:text-[#D3C8B8] mb-4">
                    {(currentWeek.topics ?? []).map((topic) => (
                      <li key={topic}>• {topic}</li>
                    ))}
                  </ul>
                  <div className="space-y-2 border-t border-[#DFD5C5] dark:border-white/10 pt-3">
                    {(currentWeek.resources ?? []).map((res) => (
                      <a
                        key={res.label}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-[#DFD5C5] dark:border-white/10 px-3 py-2 text-xs font-medium text-[#3B3028] dark:text-[#EDE5D8] hover:bg-[#F7F3EC] dark:hover:bg-white/5"
                      >
                        <span>{res.label}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[#A49B78]" />
                      </a>
                    ))}
                  </div>
                </Card>

                <Card>
                  <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-2 flex items-center gap-2">
                    <FolderGit2 className="h-4 w-4 text-[#A49B78]" />
                    Mini Project & Coding
                  </h3>
                  <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mb-3">
                    {currentWeek.mini_project}
                  </p>
                  {(currentWeek.coding_assignments ?? []).map((ca) => (
                    <p key={ca} className="text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">
                      • {ca}
                    </p>
                  ))}
                </Card>

                <Card glow>
                  <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-2 flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-[#4E7A58]" />
                    End-of-Week Assessment
                  </h3>
                  <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mb-3">
                    Skills are only marked mastered after passing the weekly assessment.
                  </p>
                  <Link to={`/dashboard/assessments?week=${currentWeek.week_number}`}>
                    <Button size="sm" className="w-full">
                      Take Week {currentWeek.week_number} Assessment
                    </Button>
                  </Link>
                </Card>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
