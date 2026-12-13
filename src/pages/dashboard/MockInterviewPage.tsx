import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ChevronRight, History, Lock, Send, Sparkles, Video } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type { InterviewQuestionRow, MockInterviewRow } from '../../types/database';

const CATEGORIES = [
  { key: 'technical', label: 'Technical' },
  { key: 'hr', label: 'HR' },
  { key: 'project_based', label: 'Project-Based' },
  { key: 'behavioral', label: 'Behavioral' },
  { key: 'company_specific', label: 'Company-Specific' },
  { key: 'situational', label: 'Situational' },
] as const;

interface EvaluatedAnswer {
  score: number;
  rubric_scores?: Record<string, number>;
  strengths?: string[];
  weaknesses?: string[];
  suggested_answer?: string;
  suggestions?: string[];
}

export function MockInterviewPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [roadmapCompleted, setRoadmapCompleted] = useState<boolean | null>(null);
  const [category, setCategory] = useState<string>('technical');
  const [interview, setInterview] = useState<MockInterviewRow | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestionRow[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<EvaluatedAnswer | null>(null);
  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from('learning_roadmaps')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_completed', true)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        setRoadmapCompleted(Boolean(data));
      });
  }, [user]);

  if (roadmapCompleted === false) {
    return (
      <Card className="p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F3EC] dark:bg-[#382E27] border border-[#DFD5C5] dark:border-white/10">
          <Lock className="h-6 w-6 text-[#A49B78]" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          AI Mock Interview Locked
        </h2>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8] max-w-md mx-auto">
          Complete all 5 weeks and all 5 weekly assessments in your personalized roadmap to unlock
          tailored AI Mock Interviews.
        </p>
        <Link to="/dashboard/roadmap">
          <Button size="sm">Go to 5-Week Roadmap</Button>
        </Link>
      </Card>
    );
  }

  const handleStart = async () => {
    setStarting(true);
    setEvaluation(null);
    setAnswer('');
    setQIndex(0);
    try {
      const res = await invokeCareerAi<{
        interview: MockInterviewRow;
        questions: InterviewQuestionRow[];
      }>({
        action: 'start_interview',
        category,
        company: profile?.target_company || 'Google',
        role: profile?.target_role || 'Software Engineer',
      });
      setInterview(res.interview);
      setQuestions(res.questions ?? []);
      showToast('Resume-based mock interview started.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to start interview.', 'error');
    } finally {
      setStarting(false);
    }
  };

  const currentQ = questions[qIndex];

  const handleSubmitAnswer = async (e: FormEvent) => {
    e.preventDefault();
    if (!interview || !currentQ || !answer.trim()) return;
    setEvaluating(true);
    try {
      const res = await invokeCareerAi<{ answer: EvaluatedAnswer; overallScore: number }>({
        action: 'evaluate_answer',
        interviewId: interview.id,
        questionId: currentQ.id,
        questionText: currentQ.question_text,
        answerText: answer.trim(),
        isFinalQuestion: qIndex === questions.length - 1,
      });
      setEvaluation(res.answer);
      showToast(`Answer evaluated: ${res.answer.score}/100`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Evaluation failed.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const handleNext = () => {
    if (qIndex < questions.length - 1) {
      setQIndex((i) => i + 1);
      setAnswer('');
      setEvaluation(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Resume-Based AI Mock Interview
            </h1>
            <Badge variant="emerald">Gemini AI</Badge>
          </div>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Tailored to your uploaded resume, target company, role, and skill gaps.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to="/dashboard/live-interview">
            <Button variant="outline" size="sm">
              <Video className="h-4 w-4 text-[#A49B78]" />
              Live Camera Mode
            </Button>
          </Link>
          <Link to="/dashboard/interview-history">
            <Button variant="outline" size="sm">
              <History className="h-4 w-4" />
              History
            </Button>
          </Link>
        </div>
      </div>

      {/* Category Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium border transition-all cursor-pointer ${
                category === c.key
                  ? 'bg-[#A49B78] text-white border-[#A49B78]'
                  : 'border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#2E2620] text-[#3B3028] dark:text-[#D3C8B8] hover:bg-[#F7F3EC]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <Button isLoading={starting} onClick={handleStart}>
          <Sparkles className="h-4 w-4" />
          {interview ? 'New Interview' : 'Start AI Interview'}
        </Button>
      </div>

      {starting ? (
        <AILoadingPulse label="Generating resume & role-specific interview questions..." />
      ) : !interview || !currentQ ? (
        <Card className="p-10 text-center space-y-3">
          <Bot className="h-9 w-9 text-[#A49B78] mx-auto" />
          <p className="text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
            Select an interview category and click &ldquo;Start AI Interview&rdquo;
          </p>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] max-w-md mx-auto">
            Questions are generated from your uploaded resume projects, skills, and target role (
            {profile?.target_company || 'Google'} · {profile?.target_role || 'Software Engineer'}).
          </p>
        </Card>
      ) : (
        <Card glow className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Bot className="h-5 w-5 text-[#A49B78]" />
              <span className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Question {qIndex + 1} of {questions.length}
              </span>
            </div>
            <Badge variant="cyan">{category.replace('_', ' ')}</Badge>
          </div>

          <div className="rounded-2xl bg-[#F7F3EC] dark:bg-white/[0.04] border border-[#DFD5C5]/60 dark:border-white/10 p-5">
            <p className="text-base font-medium text-[#3B3028] dark:text-[#EDE5D8] leading-relaxed">
              {currentQ.question_text}
            </p>
          </div>

          <form onSubmit={handleSubmitAnswer} className="space-y-3">
            <textarea
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your structured answer here..."
              className="w-full rounded-2xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] p-4 text-sm text-[#3B3028] dark:text-[#EDE5D8] focus:border-[#A49B78] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8] font-mono">
                {answer.trim() ? answer.trim().split(/\s+/).length : 0} words
              </span>
              <div className="flex gap-2">
                <Button type="submit" isLoading={evaluating} disabled={!answer.trim()}>
                  <Send className="h-4 w-4" />
                  Submit & Evaluate
                </Button>
                {qIndex < questions.length - 1 && (
                  <Button type="button" variant="outline" onClick={handleNext}>
                    Next Question
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </form>

          {evaluation && (
            <div className="rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-white/[0.04] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  AI Evaluation Breakdown
                </span>
                <Badge variant={evaluation.score >= 75 ? 'emerald' : 'amber'}>
                  Score: {evaluation.score} / 100
                </Badge>
              </div>

              {evaluation.rubric_scores && (
                <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 text-xs">
                  {Object.entries(evaluation.rubric_scores).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-[#FFFFFF] dark:bg-[#231D18] border border-[#DFD5C5]/60 dark:border-white/10 px-3 py-2 flex justify-between">
                      <span className="capitalize text-[#6E6256] dark:text-[#D3C8B8]">{k.replace('_', ' ')}</span>
                      <span className="font-mono font-semibold text-[#3B3028] dark:text-[#EDE5D8]">{v}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-semibold text-[#2E5A38] dark:text-emerald-300 mb-1">Strengths</p>
                  {(evaluation.strengths ?? []).map((s) => (
                    <p key={s} className="text-[#3B3028] dark:text-[#EDE5D8]">• {s}</p>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-[#7A591B] dark:text-amber-300 mb-1">Weaknesses</p>
                  {(evaluation.weaknesses ?? []).map((w) => (
                    <p key={w} className="text-[#3B3028] dark:text-[#EDE5D8]">• {w}</p>
                  ))}
                </div>
              </div>

              {evaluation.suggested_answer && (
                <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#231D18] p-3.5 border border-[#DFD5C5] dark:border-white/10 text-xs">
                  <p className="font-semibold text-[#A49B78] mb-1">Improved Sample Answer</p>
                  <p className="text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                    {evaluation.suggested_answer}
                  </p>
                </div>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
