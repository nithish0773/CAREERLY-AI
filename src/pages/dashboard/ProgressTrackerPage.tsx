import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  Download,
  FolderGit2,
  Lock,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type {
  CareerProgressRow,
  CertificateRow,
  LearningRoadmapRow,
  MockInterviewRow,
  RoadmapTaskRow,
} from '../../types/database';

export function ProgressTrackerPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [progress, setProgress] = useState<CareerProgressRow | null>(null);
  const [roadmap, setRoadmap] = useState<LearningRoadmapRow | null>(null);
  const [tasks, setTasks] = useState<RoadmapTaskRow[]>([]);
  const [interviews, setInterviews] = useState<MockInterviewRow[]>([]);
  const [hasResumeVersion, setHasResumeVersion] = useState(false);
  const [certificates, setCertificates] = useState<CertificateRow[]>([]);
  const [generatingCert, setGeneratingCert] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    const [progRes, rmRes, tkRes, intRes, verRes, certRes] = await Promise.all([
      supabase.from('career_progress').select('*').eq('user_id', user.id).maybeSingle(),
      supabase
        .from('learning_roadmaps')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from('roadmap_tasks').select('*').eq('user_id', user.id),
      supabase
        .from('mock_interviews')
        .select('*')
        .eq('user_id', user.id)
        .not('overall_score', 'is', null)
        .order('created_at', { ascending: true }),
      supabase.from('resume_versions').select('id').eq('user_id', user.id).limit(1),
      supabase
        .from('certificates')
        .select('*')
        .eq('user_id', user.id)
        .order('issued_at', { ascending: false }),
    ]);

    if (progRes.data) setProgress(progRes.data as CareerProgressRow);
    if (rmRes.data) setRoadmap(rmRes.data as LearningRoadmapRow);
    setTasks((tkRes.data as RoadmapTaskRow[]) ?? []);
    setInterviews((intRes.data as MockInterviewRow[]) ?? []);
    setHasResumeVersion(((verRes.data as Array<{ id: string }>) ?? []).length > 0);
    setCertificates((certRes.data as CertificateRow[]) ?? []);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalSkills = progress?.total_skills ?? 0;
  const verifiedSkills = progress?.verified_skills_count ?? 0;
  const pendingSkills = Math.max(0, totalSkills - verifiedSkills);

  const skillSplit =
    totalSkills > 0
      ? [
          { name: 'Verified Skills', value: verifiedSkills, color: '#A49B78' },
          { name: 'In Progress', value: pendingSkills, color: '#3B3028' },
        ]
      : [{ name: 'No Skills Yet', value: 1, color: '#DFD5C5' }];

  const readinessHistory = (progress?.readiness_history ?? []).map((item, idx) => ({
    label: item.label || `S${idx + 1}`,
    readiness: item.score,
  }));

  const interviewTrend = interviews.map((item, idx) => ({
    session: `#${idx + 1}`,
    score: item.overall_score ?? 0,
  }));

  const completedWeeks = roadmap?.completed_weeks ?? [];
  const condFiveWeeks = Boolean(roadmap?.is_completed);
  const condAssessments = [1, 2, 3, 4, 5].every((w) => completedWeeks.includes(w));
  const condDailyTasks =
    tasks.length > 0 && tasks.every((t) => t.is_completed);
  const condResume = hasResumeVersion;
  const canUnlockCertificate =
    condFiveWeeks && condAssessments && condDailyTasks && condResume;

  const handleGenerateCertificate = async () => {
    setGeneratingCert(true);
    try {
      await invokeCareerAi<{ certificate: CertificateRow }>({
        action: 'generate_certificate',
      });
      showToast('Course Completion Certificate generated!');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to generate certificate.',
        'error'
      );
    } finally {
      setGeneratingCert(false);
    }
  };

  const handlePrintCertificate = (cert: CertificateRow) => {
    const win = window.open('', '_blank', 'width=900,height=650');
    if (!win) {
      window.print();
      return;
    }
    const issued = new Date(cert.issued_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>CAREERLY-AI Certificate - ${cert.certificate_code}</title>
          <style>
            body { font-family: Georgia, serif; background: #EDE5D8; margin: 0; padding: 40px; color: #3B3028; }
            .frame { border: 8px double #A49B78; background: #FFF; padding: 52px; max-width: 780px; margin: 0 auto; text-align: center; }
            .brand { font-family: sans-serif; font-size: 14px; font-weight: 800; letter-spacing: 4px; color: #A49B78; }
            h1 { font-size: 36px; margin: 16px 0 8px; color: #3B3028; }
            .sub { font-size: 15px; color: #6E6256; margin-bottom: 28px; }
            .name { font-size: 32px; font-weight: bold; border-bottom: 2px solid #A49B78; display: inline-block; padding: 0 24px 8px; margin: 12px 0 20px; }
            .course { font-size: 20px; font-weight: 600; color: #3B3028; margin: 8px 0 28px; }
            .meta { display: flex; justify-content: space-between; font-family: sans-serif; font-size: 12px; color: #6E6256; border-top: 1px solid #DFD5C5; padding-top: 18px; margin-top: 28px; }
          </style>
        </head>
        <body>
          <div class="frame">
            <div class="brand">CAREERLY-AI • OFFICIAL CREDENTIAL</div>
            <h1>Certificate of Completion</h1>
            <p class="sub">This certifies that</p>
            <div class="name">${cert.student_name}</div>
            <p class="sub">has successfully completed all 5 weeks, assessments, daily learning modules, and AI resume milestones for</p>
            <div class="course">${cert.course_title}</div>
            <div class="meta">
              <span>Issued: ${issued}</span>
              <span>Readiness Score: ${cert.readiness_score}%</span>
              <span>Verification ID: ${cert.certificate_code}</span>
            </div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Career Progress & Certificate
          </h1>
          <Badge variant="emerald">Live Supabase Sync</Badge>
        </div>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Real-time telemetry across verified skills, projects, interviews, roadmap completion, and
          your official Course Completion Certificate.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Overall Readiness</span>
            <TrendingUp className="h-4 w-4 text-[#A49B78]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#A49B78]">
            {progress?.career_readiness_score ?? 0}%
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Skills Verified</span>
            <Award className="h-4 w-4 text-[#3B3028] dark:text-[#EDE5D8]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            {verifiedSkills} / {totalSkills}
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Projects Verified</span>
            <FolderGit2 className="h-4 w-4 text-[#4E7A58]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#4E7A58]">
            {progress?.completed_projects_count ?? 0} / 5
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Interview Avg</span>
            <CheckCircle2 className="h-4 w-4 text-[#A49B78]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            {progress?.interview_avg_score ?? 0}%
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
            Learning & Readiness Progression
          </h2>
          {readinessHistory.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={readinessHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                  <XAxis dataKey="label" stroke="#8A7E70" fontSize={12} tickLine={false} />
                  <YAxis stroke="#8A7E70" fontSize={12} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#3B3028',
                      border: '1px solid rgba(223,213,197,0.25)',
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
                    fill="#A49B78"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] py-12 text-center">
              No readiness snapshots yet. Progress updates automatically as you complete lessons and
              assessments.
            </p>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
            Skill Verification Breakdown
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={skillSplit}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {skillSplit.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#3B3028',
                    border: '1px solid rgba(223,213,197,0.25)',
                    borderRadius: '12px',
                    color: '#EDE5D8',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
            {skillSplit.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}: {totalSkills > 0 ? s.value : 0}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Interview Score Trend */}
      <Card>
        <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
          Mock Interview Score Progression
        </h2>
        {interviewTrend.length > 0 ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={interviewTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                <XAxis dataKey="session" stroke="#8A7E70" fontSize={12} tickLine={false} />
                <YAxis stroke="#8A7E70" fontSize={12} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#3B3028',
                    border: '1px solid rgba(223,213,197,0.25)',
                    borderRadius: '12px',
                    color: '#EDE5D8',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" name="Score %" fill="#A49B78" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] py-8 text-center">
            No completed mock interviews yet. Complete the 5-week roadmap to unlock AI Mock
            Interviews.
          </p>
        )}
      </Card>

      {/* Course Completion Certificate */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8] flex items-center gap-2">
              {canUnlockCertificate ? (
                <Award className="h-5 w-5 text-[#A49B78]" />
              ) : (
                <Lock className="h-5 w-5 text-[#8A7E70]" />
              )}
              Course Completion Certificate
            </h2>
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
              Automatically unlocks once all 4 graduation milestones are verified in Supabase.
            </p>
          </div>

          <Button
            size="sm"
            disabled={!canUnlockCertificate || generatingCert}
            isLoading={generatingCert}
            onClick={handleGenerateCertificate}
          >
            <Sparkles className="h-4 w-4" />
            {certificates.length > 0 ? 'View / Issue Certificate' : 'Generate Certificate'}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-5">
          {[
            { label: 'Complete all 5 weeks', met: condFiveWeeks },
            { label: 'Pass all 5 weekly assessments', met: condAssessments },
            { label: 'Finish all daily classes', met: condDailyTasks },
            { label: 'Save final AI Resume', met: condResume },
          ].map((c) => (
            <div
              key={c.label}
              className="flex items-center gap-2.5 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-[#231D18] p-3 text-xs"
            >
              {c.met ? (
                <CheckCircle2 className="h-4 w-4 text-[#4E7A58] shrink-0" />
              ) : (
                <Lock className="h-4 w-4 text-[#8A7E70] shrink-0" />
              )}
              <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">{c.label}</span>
            </div>
          ))}
        </div>

        {certificates.length > 0 && (
          <div className="space-y-4">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-2xl border-2 border-[#A49B78] bg-[#FFFFFF] dark:bg-[#231D18] p-6 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#A49B78]">
                    CAREERLY-AI Official Credential
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                    {cert.student_name} — {cert.course_title}
                  </h3>
                  <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                    Issued {new Date(cert.issued_at).toLocaleDateString()} · Readiness:{' '}
                    {cert.readiness_score}% · Verification ID:{' '}
                    <span className="font-mono font-semibold">{cert.certificate_code}</span>
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => handlePrintCertificate(cert)}>
                  <Download className="h-4 w-4" />
                  Download / Print PDF
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
