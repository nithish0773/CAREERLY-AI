import { useCallback, useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Compass, Sparkles, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { AILoadingPulse } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { invokeCareerAi } from '../../utils/careerAiClient';
import type { JobRecommendationRow } from '../../types/database';

export function JobRecommendationsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [recs, setRecs] = useState<JobRecommendationRow[]>([]);
  const [industry, setIndustry] = useState('');
  const [targetCompanies, setTargetCompanies] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadRecommendations = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [recRes, prefRes] = await Promise.all([
      supabase
        .from('job_recommendations')
        .select('*')
        .eq('user_id', user.id)
        .order('match_percentage', { ascending: false }),
      supabase.from('career_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    ]);

    if (!recRes.error && recRes.data) {
      setRecs(recRes.data as JobRecommendationRow[]);
    }
    if (!prefRes.error && prefRes.data) {
      setIndustry(prefRes.data.preferred_industry ?? '');
      const companies = prefRes.data.target_companies as string[] | undefined;
      if (Array.isArray(companies)) setTargetCompanies(companies.join(', '));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleGenerate = async () => {
    setGenerating(true);
    setErrorMsg('');
    try {
      const data = await invokeCareerAi<{ recommendations: JobRecommendationRow[] }>({
        action: 'recommend_roles',
        preferences: {
          preferred_industry: industry.trim() || undefined,
          target_companies: targetCompanies
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      setRecs(data.recommendations ?? []);
      showToast('Job role recommendations generated from your resume.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate recommendations.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
              AI Job Role Identification
            </h1>
            <Badge variant="emerald">Resume-Grounded</Badge>
          </div>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Recommends suitable roles based strictly on your uploaded resume evidence, skills,
            education, and career preferences.
          </p>
        </div>

        <Button isLoading={generating} onClick={handleGenerate}>
          <Sparkles className="h-4 w-4" />
          Identify Matching Roles
        </Button>
      </div>

      {/* Preferences Card */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1.5">
              Preferred Industry
            </label>
            <input
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. Cloud SaaS, FinTech, AI/ML"
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2.5 focus:border-[#A49B78] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1.5">
              Target Companies (comma-separated)
            </label>
            <input
              value={targetCompanies}
              onChange={(e) => setTargetCompanies(e.target.value)}
              placeholder={profile?.target_company || 'e.g. Google, Microsoft, Amazon'}
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2.5 focus:border-[#A49B78] focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="rounded-xl border border-[#8F3232]/25 bg-[#FCECEC] dark:bg-rose-500/10 px-4 py-3 text-xs text-[#8F3232] dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {loading || generating ? (
        <AILoadingPulse
          label={generating ? 'Matching your resume evidence with industry roles...' : 'Loading recommendations...'}
        />
      ) : recs.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Briefcase className="h-8 w-8 text-[#A49B78] mx-auto" />
          <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">
            No job recommendations generated yet
          </p>
          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] max-w-md mx-auto">
            Upload your resume in the Resume Analyzer first, then click &ldquo;Identify Matching
            Roles&rdquo; above.
          </p>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {recs.map((rec) => (
            <Card key={rec.id} hoverable className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                    {rec.job_role}
                  </h2>
                  <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8] mt-0.5">{rec.reasoning}</p>
                </div>
                <Badge variant={rec.match_percentage >= 75 ? 'emerald' : 'cyan'}>
                  {rec.match_percentage}% Match
                </Badge>
              </div>

              <ProgressBar value={rec.match_percentage} color="purple" />

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-semibold text-[#2E5A38] dark:text-emerald-300 mb-1.5">Available Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.available_skills.map((s) => (
                      <Badge key={s} variant="emerald">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-[#8F3232] dark:text-rose-300 mb-1.5">Missing Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {rec.missing_skills.map((s) => (
                      <Badge key={s} variant="rose">{s}</Badge>
                    ))}
                  </div>
                </div>
              </div>

              {rec.resume_evidence.length > 0 && (
                <div className="rounded-xl bg-[#F7F3EC] dark:bg-white/[0.02] border border-[#DFD5C5] dark:border-white/[0.06] p-3 text-xs space-y-1">
                  <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">Resume Evidence</p>
                  {rec.resume_evidence.map((ev) => (
                    <p key={ev} className="text-[#6E6256] dark:text-[#D3C8B8] flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#A49B78] shrink-0 mt-0.5" />
                      <span>{ev}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#DFD5C5] dark:border-white/[0.06] pt-3 text-xs">
                <span className="text-[#6E6256] dark:text-[#D3C8B8] truncate max-w-[260px]">
                  Next: {rec.next_steps[0] || 'Run Skill Gap Analysis'}
                </span>
                <Link to="/dashboard/skill-gap">
                  <Button size="sm" variant="outline">
                    <Target className="h-3.5 w-3.5" />
                    Analyze Gap
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <Link to="/dashboard/roadmap">
          <Button variant="ghost" size="sm">
            <Compass className="h-4 w-4" />
            Go to Five-Week Roadmap
          </Button>
        </Link>
      </div>
    </div>
  );
}
