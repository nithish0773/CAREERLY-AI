import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type {
  AssessmentAttemptRow,
  LearningRoadmapRow,
  RoadmapWeekRow,
  WeeklyAssessmentRow,
} from '../../types/database';

export function WeeklyAssessmentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialWeek = Number(searchParams.get('week')) || 1;

  const [roadmap, setRoadmap] = useState<LearningRoadmapRow | null>(null);
  const [weeks, setWeeks] = useState<RoadmapWeekRow[]>([]);
  const [selectedWeek, setSelectedWeek] = useState(initialWeek);
  const [assessment, setAssessment] = useState<WeeklyAssessmentRow | null>(null);
  const [attempts, setAttempts] = useState<AssessmentAttemptRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  const loadData = useCallback(async () => {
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
      setRoadmap(rm as LearningRoadmapRow);
      const [wkRes, asRes, atRes] = await Promise.all([
        supabase.from('roadmap_weeks').select('*').eq('roadmap_id', rm.id).order('week_number'),
        supabase
          .from('weekly_assessments')
          .select('*')
          .eq('roadmap_id', rm.id)
          .eq('week_number', selectedWeek)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('assessment_attempts')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
      ]);
      setWeeks((wkRes.data as RoadmapWeekRow[]) ?? []);
      setAssessment((asRes.data as WeeklyAssessmentRow | null) ?? null);
      setAttempts((atRes.data as AssessmentAttemptRow[]) ?? []);
    }
    setLoading(false);
  }, [user, selectedWeek]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async () => {
    if (!roadmap) return;
    setGenerating(true);
    try {
      const wk = weeks.find((w) => w.week_number === selectedWeek);
      const res = await invokeCareerAi<{ assessment: WeeklyAssessmentRow }>({
        action: 'generate_assessment',
        roadmapId: roadmap.id,
        weekNumber: selectedWeek,
        weekTitle: wk?.title ?? `Week ${selectedWeek}`,
        topics: wk?.topics ?? [],
      });
      setAssessment(res.assessment);
      setAnswers({});
      showToast(`Week ${selectedWeek} assessment generated.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate assessment.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    setEvaluating(true);
    try {
      const res = await invokeCareerAi<{ attempt: AssessmentAttemptRow }>({
        action: 'evaluate_assessment',
        assessmentId: assessment.id,
        answers,
      });
      setAttempts((prev) => [res.attempt, ...prev]);
      showToast(`Assessment graded: ${res.attempt.score}/100`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Evaluation failed.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const latestAttempt = assessment
    ? attempts.find((a) => a.assessment_id === assessment.id)
    : attempts[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Weekly AI Assessments
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Verify weekly mastery with MCQs, technical, practical, and scenario questions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(Number(e.target.value))}
            className="rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#2E2620] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 text-xs focus:border-[#A49B78] focus:outline-none"
          >
            {[1, 2, 3, 4, 5].map((w) => (
              <option key={w} value={w}>
                Week {w}
              </option>
            ))}
          </select>
          <Button isLoading={generating} disabled={!roadmap} onClick={handleGenerate}>
            <Sparkles className="h-4 w-4" />
            Generate Assessment
          </Button>
        </div>
      </div>

      {loading || generating ? (
        <AILoadingPulse label={generating ? 'Generating assessment questions...' : 'Loading assessments...'} />
      ) : !roadmap ? (
        <Card className="p-8 text-center text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Generate a 5-Week Roadmap first to unlock weekly assessments.
        </Card>
      ) : !assessment ? (
        <Card className="p-8 text-center space-y-2">
          <ClipboardCheck className="h-8 w-8 text-[#A49B78] mx-auto" />
          <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">
            No assessment generated for Week {selectedWeek} yet
          </p>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
            Click &ldquo;Generate Assessment&rdquo; above to begin.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
              {assessment.title}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              {assessment.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#A49B78]">Q{idx + 1}</span>
                    <Badge variant="cyan">{q.type}</Badge>
                  </div>
                  <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">{q.question}</p>

                  {q.options && q.options.length > 0 ? (
                    <div className="space-y-2">
                      {q.options.map((opt) => (
                        <label
                          key={opt}
                          className="flex items-center gap-2.5 text-xs text-[#3B3028] dark:text-[#D3C8B8] cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            value={opt}
                            checked={answers[q.id] === opt}
                            onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                            className="accent-[#A49B78]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      rows={3}
                      value={answers[q.id] ?? ''}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Write your technical/practical answer..."
                      className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] p-3 text-xs focus:border-[#A49B78] focus:outline-none"
                    />
                  )}
                </div>
              ))}
              <Button type="submit" isLoading={evaluating}>
                Submit & Evaluate with AI
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-base font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Latest Evaluation Results
            </h2>
            {!latestAttempt ? (
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                Submit your answers to view AI scores, explanations, and weak areas.
              </p>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">Overall Score</span>
                  <Badge variant={latestAttempt.score >= 70 ? 'emerald' : 'amber'}>
                    {latestAttempt.score} / 100
                  </Badge>
                </div>

                {(latestAttempt.evaluations ?? []).map((ev, i) => (
                  <div
                    key={`${ev.question_id}-${i}`}
                    className="rounded-xl border border-[#DFD5C5] dark:border-white/10 p-3 space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                      <span>{ev.question_id}</span>
                      <span className="text-[#2E5A38] dark:text-emerald-300">{ev.score}/100</span>
                    </div>
                    <p className="text-[#6E6256] dark:text-[#D3C8B8]">
                      <strong>Correct:</strong> {ev.correct_answer}
                    </p>
                    <p className="text-[#6E6256] dark:text-[#D3C8B8]">{ev.explanation}</p>
                  </div>
                ))}

                {latestAttempt.weak_areas?.length > 0 && (
                  <div>
                    <p className="font-semibold text-[#7A591B] dark:text-amber-300 mb-1">Weak Areas</p>
                    {latestAttempt.weak_areas.map((w) => (
                      <p key={w} className="text-[#6E6256] dark:text-[#D3C8B8]">• {w}</p>
                    ))}
                  </div>
                )}

                {latestAttempt.suggestions?.length > 0 && (
                  <div>
                    <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-1">Suggestions</p>
                    {latestAttempt.suggestions.map((s) => (
                      <p key={s} className="flex items-start gap-1.5 text-[#6E6256] dark:text-[#D3C8B8]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#A49B78] shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
