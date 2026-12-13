import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CameraOff, Info, Lock, Mic, Send, ShieldCheck, Square } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type { InterviewQuestionRow, MockInterviewRow } from '../../types/database';

export function LiveCameraInterviewPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [roadmapCompleted, setRoadmapCompleted] = useState<boolean | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [consentGiven, setConsentGiven] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [interview, setInterview] = useState<MockInterviewRow | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestionRow[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [responseNotes, setResponseNotes] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const stopMediaTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (supabase && user) {
      supabase
        .from('learning_roadmaps')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_completed', true)
        .limit(1)
        .maybeSingle()
        .then(({ data }) => setRoadmapCompleted(Boolean(data)));
    }
    return () => stopMediaTracks();
  }, [user]);

  if (roadmapCompleted === false) {
    return (
      <Card className="p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F3EC] dark:bg-[#382E27] border border-[#DFD5C5] dark:border-white/10">
          <Lock className="h-6 w-6 text-[#A49B78]" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          Live Camera Interview Locked
        </h2>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8] max-w-md mx-auto">
          Complete all 5 weeks and all 5 weekly assessments in your roadmap to unlock Live Camera
          Mock Interviews.
        </p>
        <Link to="/dashboard/roadmap">
          <Button size="sm">Go to 5-Week Roadmap</Button>
        </Link>
      </Card>
    );
  }

  const handleApproveAndStart = async () => {
    setCameraError('');
    setLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setConsentGiven(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);

      const res = await invokeCareerAi<{
        interview: MockInterviewRow;
        questions: InterviewQuestionRow[];
      }>({
        action: 'start_interview',
        category: 'behavioral',
        company: profile?.target_company || 'Google',
        role: profile?.target_role || 'Software Engineer',
        isLiveCamera: true,
      });
      setInterview(res.interview);
      setQuestions(res.questions ?? []);
      setQIndex(0);
    } catch (err) {
      stopMediaTracks();
      setConsentGiven(false);
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera/Microphone permission was denied or unavailable.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStopInterview = () => {
    stopMediaTracks();
    setConsentGiven(false);
    showToast('Camera and microphone stopped.');
  };

  const handleEvaluate = async () => {
    const q = questions[qIndex];
    if (!interview || !q || !responseNotes.trim()) return;
    setLoading(true);
    try {
      const res = await invokeCareerAi<{
        answer: { score: number; suggested_answer?: string; strengths?: string[] };
      }>({
        action: 'evaluate_answer',
        interviewId: interview.id,
        questionId: q.id,
        questionText: q.question_text,
        answerText: responseNotes.trim(),
        isFinalQuestion: qIndex === questions.length - 1,
      });
      setFeedback(
        `Score: ${res.answer.score}/100 — ${(res.answer.strengths ?? []).join(' ')} Suggested: ${res.answer.suggested_answer ?? ''}`
      );
      if (qIndex < questions.length - 1) {
        setQIndex((i) => i + 1);
        setResponseNotes('');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Evaluation failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Live Camera AI Interview (Optional)
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Practice on-camera interview delivery with explicit permission and instant stop control.
          </p>
        </div>

        {consentGiven && (
          <Button variant="outline" size="sm" onClick={handleStopInterview}>
            <Square className="h-3.5 w-3.5 text-[#8F3232]" />
            Stop Interview Immediately
          </Button>
        )}
      </div>

      {/* Honest Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-white/[0.03] px-4 py-3 text-xs text-[#3B3028] dark:text-[#EDE5D8]">
        <Info className="h-4 w-4 text-[#A49B78] shrink-0 mt-0.5" />
        <p>
          Privacy & Fairness Notice: Your camera preview stays local in your browser for self-practice.
          AI evaluation assesses only the written/transcribed answer content you submit—it never
          claims to measure emotions, personality, or confidence from facial appearance.
        </p>
      </div>

      {!consentGiven ? (
        <Card glow className="max-w-xl mx-auto p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7F3EC] dark:bg-white/[0.06] text-[#A49B78]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                Camera & Microphone Consent
              </h2>
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Explicit permission required before starting</p>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
            <li className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[#A49B78]" />
              Video stream is displayed locally as a mirror preview and is not uploaded.
            </li>
            <li className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-[#A49B78]" />
              Microphone access is requested only while the session is active.
            </li>
          </ul>

          {cameraError && (
            <div className="rounded-xl border border-[#8F3232]/25 bg-[#FCECEC] dark:bg-rose-500/10 p-3 text-xs text-[#8F3232] dark:text-rose-300">
              {cameraError}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button isLoading={loading} onClick={handleApproveAndStart}>
              Approve Camera & Start
            </Button>
            <Button variant="outline" onClick={() => setCameraError('Camera access declined.')}>
              <CameraOff className="h-4 w-4" />
              Decline
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">Local Camera Preview</span>
              <Badge variant="emerald">Live</Badge>
            </div>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full rounded-2xl bg-[#3B3028] aspect-video object-cover"
            />
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <Badge variant="cyan">
              Question {qIndex + 1} of {questions.length}
            </Badge>
            <p className="text-base font-medium text-[#3B3028] dark:text-[#EDE5D8]">
              {questions[qIndex]?.question_text}
            </p>
            <textarea
              rows={4}
              value={responseNotes}
              onChange={(e) => setResponseNotes(e.target.value)}
              placeholder="Summarize or paste your spoken answer for AI evaluation..."
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] p-3 text-xs focus:border-[#A49B78] focus:outline-none"
            />
            <Button isLoading={loading} disabled={!responseNotes.trim()} onClick={handleEvaluate}>
              <Send className="h-4 w-4" />
              Evaluate Response
            </Button>

            {feedback && (
              <div className="rounded-xl border border-[#4E7A58]/30 bg-[#EAF3EC] dark:bg-emerald-500/10 p-3.5 text-xs text-[#2E5A38] dark:text-emerald-300">
                {feedback}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
