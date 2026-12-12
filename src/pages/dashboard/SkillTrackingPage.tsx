import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Plus } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import type { SkillEvidenceRow, SkillRow } from '../../types/database';

export function SkillTrackingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [evidence, setEvidence] = useState<SkillEvidenceRow[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [loading, setLoading] = useState(true);

  const loadSkills = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [skRes, evRes] = await Promise.all([
      supabase.from('skills').select('*').eq('user_id', user.id).order('proficiency', { ascending: false }),
      supabase.from('skill_evidence').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
    ]);
    setSkills((skRes.data as SkillRow[]) ?? []);
    setEvidence((evRes.data as SkillEvidenceRow[]) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleAddSkill = async () => {
    if (!supabase || !user || !newSkill.trim()) return;
    const { error } = await supabase.from('skills').upsert(
      {
        user_id: user.id,
        name: newSkill.trim(),
        proficiency: 40,
        target_proficiency: 85,
        category: 'basic',
        source: 'manual',
      },
      { onConflict: 'user_id,name' }
    );
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    setNewSkill('');
    showToast('Skill added to your persistent tracker.');
    await loadSkills();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Persistent Skill Tracking
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tracks proficiency, assessment history, and practical evidence across sessions in
            Supabase.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
            placeholder="Track a new skill..."
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] px-3 py-2 text-xs"
          />
          <Button size="sm" onClick={handleAddSkill}>
            <Plus className="h-4 w-4" />
            Add Skill
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="py-10 text-center text-xs text-slate-500">Loading tracked skills...</Card>
      ) : skills.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          No skills tracked yet. Upload a resume or add skills above.
        </Card>
      ) : (
        <>
          <Card>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
              Skill Proficiency Overview
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skills.slice(0, 12)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111827',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="proficiency" name="Proficiency %" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="h-4.5 w-4.5 text-[#22D3EE]" />
                Tracked Skills ({skills.length})
              </h2>
              <div className="space-y-3">
                {skills.map((sk) => (
                  <div key={sk.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{sk.name}</span>
                        <Badge variant={sk.source === 'verified' ? 'emerald' : 'neutral'}>
                          {sk.source}
                        </Badge>
                      </div>
                      <span className="font-mono text-slate-500">
                        {sk.proficiency}% / {sk.target_proficiency ?? 80}%
                      </span>
                    </div>
                    <ProgressBar
                      value={sk.proficiency}
                      color={sk.proficiency >= 75 ? 'emerald' : 'purple'}
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Assessment & Evidence History
              </h2>
              {evidence.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Complete weekly assessments or verified projects to record evidence.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {evidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          {ev.skill_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ev.evidence_type} · {ev.notes || 'Recorded'}
                        </p>
                      </div>
                      {ev.score !== null && <Badge variant="cyan">{ev.score}%</Badge>}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
