import { useCallback, useEffect, useState } from 'react';
import { History, MessageSquareCode } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import type { InterviewAnswerRow, InterviewQuestionRow, MockInterviewRow } from '../../types/database';

export function InterviewHistoryPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState<MockInterviewRow[]>([]);
  const [selected, setSelected] = useState<MockInterviewRow | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestionRow[]>([]);
  const [answers, setAnswers] = useState<InterviewAnswerRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('mock_interviews')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setInterviews((data as MockInterviewRow[]) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const inspectInterview = async (iv: MockInterviewRow) => {
    setSelected(iv);
    if (!supabase) return;
    const [qRes, aRes] = await Promise.all([
      supabase.from('interview_questions').select('*').eq('interview_id', iv.id).order('question_order'),
      supabase.from('interview_answers').select('*').eq('interview_id', iv.id),
    ]);
    setQuestions((qRes.data as InterviewQuestionRow[]) ?? []);
    setAnswers((aRes.data as InterviewAnswerRow[]) ?? []);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Interview History
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Review past mock interviews, answers, AI evaluations, and score progression.
        </p>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-slate-500">Loading interview history...</Card>
      ) : interviews.length === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <History className="h-8 w-8 text-slate-400 mx-auto" />
          <p className="text-sm font-medium">No interviews completed yet</p>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            {interviews.map((iv) => (
              <button
                key={iv.id}
                type="button"
                onClick={() => inspectInterview(iv)}
                className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  selected?.id === iv.id
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold capitalize flex items-center gap-1.5">
                    <MessageSquareCode className="h-3.5 w-3.5 text-[#22D3EE]" />
                    {iv.interview_type.replace('_', ' ')}
                  </span>
                  <Badge variant={iv.overall_score && iv.overall_score >= 70 ? 'emerald' : 'amber'}>
                    {iv.overall_score ?? '—'}/100
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {iv.target_company || 'General'} · {iv.target_role || 'Role'}
                </p>
                <p className="text-[11px] font-mono text-slate-400 mt-1">
                  {new Date(iv.created_at).toLocaleString()}
                </p>
              </button>
            ))}
          </div>

          <Card className="lg:col-span-7 space-y-4">
            {!selected ? (
              <p className="text-xs text-slate-500 py-12 text-center">
                Select an interview session to review questions, answers, and AI feedback.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <h2 className="font-display text-base font-bold">
                    {selected.target_company} — {selected.target_role}
                  </h2>
                  <Badge variant="emerald">Overall: {selected.overall_score ?? 0}/100</Badge>
                </div>

                {questions.map((q) => {
                  const ans = answers.find((a) => a.question_id === q.id);
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-4 space-y-2 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Q{q.question_order}: {q.question_text}
                      </p>
                      {ans ? (
                        <>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Your Answer:</strong> {ans.answer_text}
                          </p>
                          <p className="text-[#22D3EE]">
                            <strong>Score:</strong> {ans.score}/100 — {ans.feedback}
                          </p>
                          {ans.suggested_answer && (
                            <p className="text-slate-500">
                              <strong>Suggested:</strong> {ans.suggested_answer}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-slate-400">Not answered yet.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
