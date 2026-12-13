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
  Lock,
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
  const [selectedClassIdx, setSelectedClassIdx] = useState<number | null>(0);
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
      setActiveWeek(roadmapRow.is_completed ? 1 : (roadmapRow.unlocked_week ?? 1));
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
    if (!supabase || !user || !roadmap) return;
    const weekLocked = !roadmap.is_completed && task.week_number !== (roadmap.unlocked_week ?? 1);
    if (weekLocked) {
      showToast(`Week ${task.week_number} is locked. Work on Week ${roadmap.unlocked_week ?? 1}.`, 'error');
      return;
    }

    const nextCompleted = !task.is_completed;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, is_completed: nextCompleted } : t))
    );

    try {
      await invokeCareerAi({
        action: 'toggle_roadmap_task',
        taskId: task.id,
        isCompleted: nextCompleted,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update task.', 'error');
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
              const unlockedWeek = roadmap.unlocked_week ?? 1;
              const isAllDone = Boolean(roadmap.is_completed);
              const isWeekCompleted = roadmap.completed_weeks?.includes(w.week_number) ?? false;
              const isLocked = !isAllDone && w.week_number !== unlockedWeek;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    setActiveWeek(w.week_number);
                    setSelectedClassIdx(0);
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition-all ${
                    isLocked
                      ? 'border-[#DFD5C5]/60 dark:border-white/5 bg-[#F7F3EC]/60 dark:bg-[#231D18] opacity-60 cursor-not-allowed'
                      : w.week_number === activeWeek
                        ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20 cursor-pointer'
                        : 'border-[#DFD5C5] dark:border-white/[0.08] bg-[#FFFFFF] dark:bg-[#2E2620] hover:border-[#A49B78]/60 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-[#A49B78] inline-flex items-center gap-1">
                      {isLocked && <Lock className="h-3 w-3" />}
                      Week {w.week_number}
                    </span>
                    <span className="font-mono text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">
                      {isWeekCompleted ? 'Done' : isLocked ? 'Locked' : `${pct}%`}
                    </span>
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
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                        Daily Learning Classes (Click a class to open lesson materials)
                      </h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {currentWeek.daily_classes.map((cls, i) => (
                          <button
                            key={`${cls.day}-${i}`}
                            type="button"
                            onClick={() => setSelectedClassIdx(i)}
                            className={`rounded-xl border p-3 text-xs text-left transition-all cursor-pointer ${
                              selectedClassIdx === i
                                ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20'
                                : 'border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] hover:border-[#A49B78]/60'
                            }`}
                          >
                            <span className="font-mono text-[11px] text-[#A49B78]">{cls.day}</span>
                            <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8] mt-0.5">
                              {cls.title}
                            </p>
                            <p className="text-[#6E6256] dark:text-[#D3C8B8] mt-0.5 line-clamp-2">
                              {cls.summary}
                            </p>
                          </button>
                        ))}
                      </div>

                      {selectedClassIdx !== null && currentWeek.daily_classes[selectedClassIdx] && (
                        <div className="rounded-xl border border-[#A49B78]/40 bg-[#F7F3EC] dark:bg-[#231D18] p-4 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-[#A49B78]">
                              {currentWeek.daily_classes[selectedClassIdx].day} — Lesson Details
                            </span>
                            <Badge variant="neutral">Read & Practice</Badge>
                          </div>
                          <h4 className="font-display text-sm font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                            {currentWeek.daily_classes[selectedClassIdx].title}
                          </h4>
                          <p className="text-[#3B3028] dark:text-[#EDE5D8] leading-relaxed">
                            {currentWeek.daily_classes[selectedClassIdx].explanation ||
                              currentWeek.daily_classes[selectedClassIdx].summary}
                          </p>
                          {(currentWeek.daily_classes[selectedClassIdx].materials ?? []).length > 0 && (
                            <div>
                              <p className="font-semibold text-[#A49B78]">Learning Materials:</p>
                              <ul className="list-disc pl-4 text-[#6E6256] dark:text-[#D3C8B8]">
                                {currentWeek.daily_classes[selectedClassIdx].materials?.map((m, idx) => (
                                  <li key={idx}>{m}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {(currentWeek.daily_classes[selectedClassIdx].examples ?? []).length > 0 && (
                            <div>
                              <p className="font-semibold text-[#A49B78]">Relevant Examples:</p>
                              <ul className="list-disc pl-4 text-[#6E6256] dark:text-[#D3C8B8]">
                                {currentWeek.daily_classes[selectedClassIdx].examples?.map((ex, idx) => (
                                  <li key={idx}>{ex}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {currentWeek.daily_classes[selectedClassIdx].exercise && (
                            <div>
                              <p className="font-semibold text-[#A49B78]">Practical Exercise:</p>
                              <p className="text-[#6E6256] dark:text-[#D3C8B8]">
                                {currentWeek.daily_classes[selectedClassIdx].exercise}
                              </p>
                            </div>
                          )}
                          {(currentWeek.daily_classes[selectedClassIdx].resources ?? []).length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {currentWeek.daily_classes[selectedClassIdx].resources?.map((r, idx) => (
                                <a
                                  key={idx}
                                  href={r.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFD5C5] dark:border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#3B3028] dark:text-[#EDE5D8] hover:border-[#A49B78]"
                                >
                                  {r.label}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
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
