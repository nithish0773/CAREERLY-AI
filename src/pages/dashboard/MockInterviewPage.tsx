import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ChevronRight, History, Send, Sparkles, Video } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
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
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [category, setCategory] = useState<string>('technical');
  const [interview, setInterview] = useState<MockInterviewRow | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestionRow[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<EvaluatedAnswer | null>(null);
  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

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
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Resume-Based AI Mock Interview
            </h1>
            <Badge variant="emerald">Gemini AI</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tailored to your uploaded resume, target company, role, and skill gaps.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to="/dashboard/live-interview">
            <Button variant="outline" size="sm">
              <Video className="h-4 w-4 text-[#22D3EE]" />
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
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white border-transparent'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300'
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
          <Bot className="h-9 w-9 text-[#22D3EE] mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Select an interview category and click &ldquo;Start AI Interview&rdquo;
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Questions are generated from your uploaded resume projects, skills, and target role (
            {profile?.target_company || 'Google'} · {profile?.target_role || 'Software Engineer'}).
          </p>
        </Card>
      ) : (
        <Card glow className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.06] pb-4">
            <div className="flex items-center gap-2.5">
              <Bot className="h-5 w-5 text-[#22D3EE]" />
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Question {qIndex + 1} of {questions.length}
              </span>
            </div>
            <Badge variant="cyan">{category.replace('_', ' ')}</Badge>
          </div>

          <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.04] p-5">
            <p className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
              {currentQ.question_text}
            </p>
          </div>

          <form onSubmit={handleSubmitAnswer} className="space-y-3">
            <textarea
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your structured answer here..."
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] p-4 text-sm text-slate-900 dark:text-white focus:border-[#8B5CF6] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-mono">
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
            <div className="rounded-2xl border border-purple-500/25 bg-purple-500/[0.06] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  AI Evaluation Breakdown
                </span>
                <Badge variant={evaluation.score >= 75 ? 'emerald' : 'amber'}>
                  Score: {evaluation.score} / 100
                </Badge>
              </div>

              {evaluation.rubric_scores && (
                <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 text-xs">
                  {Object.entries(evaluation.rubric_scores).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-white/60 dark:bg-[#080B16] px-3 py-2 flex justify-between">
                      <span className="capitalize text-slate-500">{k.replace('_', ' ')}</span>
                      <span className="font-mono font-semibold">{v}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-semibold text-emerald-400 mb-1">Strengths</p>
                  {(evaluation.strengths ?? []).map((s) => (
                    <p key={s}>• {s}</p>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-amber-400 mb-1">Weaknesses</p>
                  {(evaluation.weaknesses ?? []).map((w) => (
                    <p key={w}>• {w}</p>
                  ))}
                </div>
              </div>

              {evaluation.suggested_answer && (
                <div className="rounded-xl bg-white/70 dark:bg-[#080B16] p-3.5 border border-slate-200 dark:border-white/10 text-xs">
                  <p className="font-semibold text-[#22D3EE] mb-1">Improved Sample Answer</p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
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
