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
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          Interview History
        </h1>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Review past mock interviews, answers, AI evaluations, and score progression.
        </p>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">Loading interview history...</Card>
      ) : interviews.length === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <History className="h-8 w-8 text-[#A49B78] mx-auto" />
          <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">No interviews completed yet</p>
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
                    ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20'
                    : 'border-[#DFD5C5] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#2E2620] hover:border-[#A49B78]/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold capitalize flex items-center gap-1.5 text-[#3B3028] dark:text-[#EDE5D8]">
                    <MessageSquareCode className="h-3.5 w-3.5 text-[#A49B78]" />
                    {iv.interview_type.replace('_', ' ')}
                  </span>
                  <Badge variant={iv.overall_score && iv.overall_score >= 70 ? 'emerald' : 'amber'}>
                    {iv.overall_score ?? '—'}/100
                  </Badge>
                </div>
                <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                  {iv.target_company || 'General'} · {iv.target_role || 'Role'}
                </p>
                <p className="text-[11px] font-mono text-[#8A7E70] mt-1">
                  {new Date(iv.created_at).toLocaleString()}
                </p>
              </button>
            ))}
          </div>

          <Card className="lg:col-span-7 space-y-4">
            {!selected ? (
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] py-12 text-center">
                Select an interview session to review questions, answers, and AI feedback.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 pb-3">
                  <h2 className="font-display text-base font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                    {selected.target_company} — {selected.target_role}
                  </h2>
                  <Badge variant="emerald">Overall: {selected.overall_score ?? 0}/100</Badge>
                </div>

                {questions.map((q) => {
                  const ans = answers.find((a) => a.question_id === q.id);
                  return (
                    <div key={q.id} className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-4 space-y-2 text-xs">
                      <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                        Q{q.question_order}: {q.question_text}
                      </p>
                      {ans ? (
                        <>
                          <p className="text-[#6E6256] dark:text-[#D3C8B8]">
                            <strong>Your Answer:</strong> {ans.answer_text}
                          </p>
                          <p className="text-[#A49B78] font-medium">
                            <strong>Score:</strong> {ans.score}/100 — {ans.feedback}
                          </p>
                          {ans.suggested_answer && (
                            <p className="text-[#6E6256] dark:text-[#D3C8B8]">
                              <strong>Suggested:</strong> {ans.suggested_answer}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-[#8A7E70]">Not answered yet.</p>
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
