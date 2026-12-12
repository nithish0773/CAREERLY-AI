import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Building2, Compass, Info, Layers, Sparkles } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';

const COMPANIES = ['Google', 'Microsoft', 'Amazon', 'Infosys', 'TCS', 'Wipro', 'Custom'];
const JOB_ROLES = [
  'Software Engineer',
  'AI Engineer',
  'Full Stack Developer',
  'Backend Developer',
  'Frontend Developer',
  'Java Developer',
  'Python Developer',
  'Data Analyst',
  'Custom',
];

interface SkillEntry {
  skill: string;
  proficiency: number;
  required: number;
}

interface SkillGapRecord {
  id: string;
  company_name: string | null;
  role_title: string | null;
  strong_skills: SkillEntry[];
  partial_skills: SkillEntry[];
  missing_skills: SkillEntry[];
  recommended_skills: string[];
  required_technical_skills: string[];
  required_soft_skills: string[];
  benchmark_source: string;
  readiness_match_pct: number;
}

export function SkillGapPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [company, setCompany] = useState(profile?.target_company || 'Google');
  const [customCompany, setCustomCompany] = useState('');
  const [role, setRole] = useState(profile?.target_role || 'Software Engineer');
  const [customRole, setCustomRole] = useState('');

  const [analysis, setAnalysis] = useState<SkillGapRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);

  const loadLatestGap = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('skill_gap_analysis')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      const rec = data as unknown as SkillGapRecord;
      setAnalysis(rec);
      if (rec.company_name && COMPANIES.includes(rec.company_name)) setCompany(rec.company_name);
      if (rec.role_title && JOB_ROLES.includes(rec.role_title)) setRole(rec.role_title);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadLatestGap();
  }, [loadLatestGap]);

  const targetCompany = company === 'Custom' ? customCompany.trim() || 'Custom Company' : company;
  const targetRole = role === 'Custom' ? customRole.trim() || 'Custom Role' : role;

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await invokeCareerAi<{ analysis: SkillGapRecord }>({
        action: 'analyze_skill_gap',
        companyName: targetCompany,
        roleTitle: targetRole,
        isCustom: company === 'Custom' || role === 'Custom',
      });
      setAnalysis(res.analysis);
      showToast(`Skill gap analysis complete for ${targetCompany} — ${targetRole}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Analysis failed.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateRoadmap = async () => {
    if (!analysis) return;
    setGeneratingRoadmap(true);
    try {
      const missingNames = [
        ...(analysis.missing_skills ?? []).map((m) => m.skill),
        ...(analysis.partial_skills ?? []).map((p) => p.skill),
      ];
      await invokeCareerAi({
        action: 'generate_roadmap',
        companyName: analysis.company_name || targetCompany,
        roleTitle: analysis.role_title || targetRole,
        missingSkills: missingNames,
      });
      showToast('Personalized 5-week roadmap generated!');
      navigate('/dashboard/roadmap');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Roadmap generation failed.', 'error');
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  const chartData = analysis
    ? [
        ...(analysis.strong_skills ?? []),
        ...(analysis.partial_skills ?? []),
        ...(analysis.missing_skills ?? []),
      ].slice(0, 10)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              Company & Role Skill Gap Analysis
            </h1>
            <Badge variant="emerald">Unified AI System</Badge>
          </div>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Compare your current resume & tracked skills against target company and role benchmarks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button isLoading={analyzing} onClick={handleAnalyze}>
            <Sparkles className="h-4 w-4" />
            Analyze Skill Gap
          </Button>
          {analysis && (
            <Button
              variant="outline"
              isLoading={generatingRoadmap}
              onClick={handleGenerateRoadmap}
            >
              <Compass className="h-4 w-4" />
              Generate 5-Week Roadmap
            </Button>
          )}
        </div>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-white/[0.03] px-4 py-3 text-xs text-[#3B3028] dark:text-[#EDE5D8]">
        <Info className="h-4 w-4 text-[#A49B78] shrink-0 mt-0.5" />
        <p>
          Benchmark Transparency: When official company hiring specifications are unavailable,
          requirements are clearly marked as <strong>estimated industry expectations</strong>.
        </p>
      </div>

      {/* Unified Company & Role Selector */}
      <Card>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              <Building2 className="h-4 w-4 text-[#A49B78]" />
              Target Company
            </label>
            <div className="flex flex-wrap gap-2">
              {COMPANIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCompany(c)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-all cursor-pointer ${
                    company === c
                      ? 'bg-[#A49B78] text-white border-[#A49B78]'
                      : 'border-[#DFD5C5] dark:border-white/10 text-[#3B3028] dark:text-[#D3C8B8] hover:bg-[#F7F3EC] dark:hover:bg-white/5'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            {company === 'Custom' && (
              <input
                value={customCompany}
                onChange={(e) => setCustomCompany(e.target.value)}
                placeholder="Enter custom company name"
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2 text-sm focus:border-[#A49B78] focus:outline-none"
              />
            )}
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              <Layers className="h-4 w-4 text-[#A49B78]" />
              Target Job Role
            </label>
            <div className="flex flex-wrap gap-2">
              {JOB_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-all cursor-pointer ${
                    role === r
                      ? 'bg-[#3B3028] text-[#EDE5D8] border-[#3B3028] dark:bg-[#A49B78] dark:text-white dark:border-[#A49B78]'
                      : 'border-[#DFD5C5] dark:border-white/10 text-[#3B3028] dark:text-[#D3C8B8] hover:bg-[#F7F3EC] dark:hover:bg-white/5'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {role === 'Custom' && (
              <input
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Enter custom job role"
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2 text-sm focus:border-[#A49B78] focus:outline-none"
              />
            )}
          </div>
        </div>
      </Card>

      {loading || analyzing ? (
        <AILoadingPulse label={analyzing ? 'Evaluating skill gaps with Gemini AI...' : 'Loading analysis...'} />
      ) : !analysis ? (
        <Card className="p-8 text-center text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Select a company and job role above, then click &ldquo;Analyze Skill Gap&rdquo;.
        </Card>
      ) : (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                  {analysis.company_name} — {analysis.role_title}
                </h2>
                <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                  Benchmark source: {analysis.benchmark_source}
                </p>
              </div>
              <Badge variant="cyan">Overall Readiness: {analysis.readiness_match_pct}%</Badge>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                  <XAxis dataKey="skill" stroke="#8A7E70" fontSize={11} tickLine={false} />
                  <YAxis stroke="#8A7E70" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#3B3028',
                      border: '1px solid rgba(223,213,197,0.25)',
                      borderRadius: '12px',
                      color: '#EDE5D8',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="proficiency" name="Your Proficiency %" fill="#A49B78" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="required" name="Required %" fill="#3B3028" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-semibold text-[#2E5A38] dark:text-emerald-300">Existing Skills</h3>
                <Badge variant="emerald">{analysis.strong_skills?.length ?? 0}</Badge>
              </div>
              <div className="space-y-3">
                {(analysis.strong_skills ?? []).map((s) => (
                  <div key={s.skill} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">{s.skill}</span>
                      <span className="font-mono text-[#6E6256] dark:text-[#D3C8B8]">{s.proficiency}%</span>
                    </div>
                    <ProgressBar value={s.proficiency} color="emerald" />
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-semibold text-[#7A591B] dark:text-amber-300">
                  Partially Developed
                </h3>
                <Badge variant="amber">{analysis.partial_skills?.length ?? 0}</Badge>
              </div>
              <div className="space-y-3">
                {(analysis.partial_skills ?? []).map((s) => (
                  <div key={s.skill} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8]">{s.skill}</span>
                      <span className="font-mono text-[#6E6256] dark:text-[#D3C8B8]">
                        {s.proficiency}% / {s.required}%
                      </span>
                    </div>
                    <ProgressBar value={s.proficiency} color="blue" />
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-semibold text-[#8F3232] dark:text-rose-300">Missing Skills</h3>
                <Badge variant="rose">{analysis.missing_skills?.length ?? 0}</Badge>
              </div>
              <div className="space-y-2.5">
                {(analysis.missing_skills ?? []).map((s) => (
                  <div
                    key={s.skill}
                    className="rounded-xl border border-[#8F3232]/20 bg-[#FCECEC]/60 dark:bg-rose-500/[0.06] p-3 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">{s.skill}</span>
                    <span className="font-mono text-[#8F3232] dark:text-rose-300">Target {s.required}%</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-3">
                Required Technical & Soft Skills
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <p className="text-[#6E6256] dark:text-[#D3C8B8] mb-1.5">Technical</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(analysis.required_technical_skills ?? []).map((t) => (
                      <Badge key={t} variant="purple">{t}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[#6E6256] dark:text-[#D3C8B8] mb-1.5">Soft Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(analysis.required_soft_skills ?? []).map((s) => (
                      <Badge key={s} variant="cyan">{s}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-3">
                Personalized Recommendations
              </h3>
              <ul className="space-y-2 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                {(analysis.recommended_skills ?? []).map((rec) => (
                  <li key={rec}>• {rec}</li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
