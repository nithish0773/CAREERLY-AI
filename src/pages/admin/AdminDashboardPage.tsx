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
  Activity,
  Compass,
  FileSearch,
  FolderCheck,
  Clock,
  MessageSquareCode,
  RefreshCw,
  Shield,
  UserCheck,
  UserX,
  Users,
  Briefcase,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import type { ProfileRow } from '../../types/database';

interface OverviewStats {
  totalStudents: number;
  totalRecruiters: number;
  totalAdmins: number;
  activeUsers: number;
  suspendedUsers: number;
  totalResumes: number;
  analyzedResumes: number;
  totalInterviews: number;
  completedInterviews: number;
  verifiedProjects: number;
  pendingProjects: number;
  totalRoadmaps: number;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<OverviewStats>({
    totalStudents: 0,
    totalRecruiters: 0,
    totalAdmins: 0,
    activeUsers: 0,
    suspendedUsers: 0,
    totalResumes: 0,
    analyzedResumes: 0,
    totalInterviews: 0,
    completedInterviews: 0,
    verifiedProjects: 0,
    pendingProjects: 0,
    totalRoadmaps: 0,
  });
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [regSeries, setRegSeries] = useState<Array<{ date: string; users: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setLoadError('');

    const [
      profRes,
      resumesRes,
      analyzedRes,
      interviewsRes,
      completedIntRes,
      verifiedProjRes,
      pendingProjRes,
      roadmapsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('resumes').select('id', { count: 'exact', head: true }),
      supabase.from('resumes').select('id', { count: 'exact', head: true }).not('ats_score', 'is', null),
      supabase.from('mock_interviews').select('id', { count: 'exact', head: true }),
      supabase.from('mock_interviews').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
      supabase.from('project_submissions').select('id', { count: 'exact', head: true }).eq('status', 'verified'),
      supabase.from('project_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('learning_roadmaps').select('id', { count: 'exact', head: true }),
    ]);

    if (profRes.error) {
      setLoadError(profRes.error.message);
    }
    const allProfiles = (profRes.data as ProfileRow[] | null) ?? [];
    setProfiles(allProfiles);

    setStats({
      totalStudents: allProfiles.filter((p) => p.role === 'student').length,
      totalRecruiters: allProfiles.filter((p) => p.role === 'recruiter').length,
      totalAdmins: allProfiles.filter((p) => p.role === 'admin').length,
      activeUsers: allProfiles.filter((p) => (p.status ?? 'active') === 'active').length,
      suspendedUsers: allProfiles.filter((p) => p.status === 'suspended').length,
      totalResumes: resumesRes.count ?? 0,
      analyzedResumes: analyzedRes.count ?? 0,
      totalInterviews: interviewsRes.count ?? 0,
      completedInterviews: completedIntRes.count ?? 0,
      verifiedProjects: verifiedProjRes.count ?? 0,
      pendingProjects: pendingProjRes.count ?? 0,
      totalRoadmaps: roadmapsRes.count ?? 0,
    });

    // Group registrations by date from actual Supabase records
    const byDate = new Map<string, number>();
    for (const p of [...allProfiles].reverse()) {
      const d = new Date(p.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      byDate.set(d, (byDate.get(d) ?? 0) + 1);
    }
    setRegSeries(Array.from(byDate.entries()).map(([date, users]) => ({ date, users })));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const kpis = [
    { label: 'Registered Students', value: stats.totalStudents, icon: Users, color: 'text-[#4E7A58]' },
    { label: 'Recruiters', value: stats.totalRecruiters, icon: Briefcase, color: 'text-[#A49B78]' },
    { label: 'Administrators', value: stats.totalAdmins, icon: Shield, color: 'text-[#3B3028] dark:text-[#EDE5D8]' },
    { label: 'Active Users', value: stats.activeUsers, icon: UserCheck, color: 'text-[#4E7A58]' },
    { label: 'Suspended Users', value: stats.suspendedUsers, icon: UserX, color: 'text-[#8F3232]' },
    { label: 'Resumes Uploaded / Analyzed', value: `${stats.totalResumes} / ${stats.analyzedResumes}`, icon: FileSearch, color: 'text-[#A49B78]' },
    { label: 'Mock Interviews', value: stats.totalInterviews, icon: MessageSquareCode, color: 'text-[#7A591B]' },
    { label: 'Verified / Pending Projects', value: `${stats.verifiedProjects} / ${stats.pendingProjects}`, icon: FolderCheck, color: 'text-[#4E7A58]' },
    { label: 'Career Roadmaps', value: stats.totalRoadmaps, icon: Compass, color: 'text-[#A49B78]' },
  ];

  const moduleBreakdown = [
    { name: 'Resumes', total: stats.totalResumes },
    { name: 'Analyzed', total: stats.analyzedResumes },
    { name: 'Roadmaps', total: stats.totalRoadmaps },
    { name: 'Interviews', total: stats.totalInterviews },
    { name: 'Verified Proj', total: stats.verifiedProjects },
  ];

  const projectPie = [
    { name: 'Verified', value: stats.verifiedProjects, color: '#4E7A58' },
    { name: 'Pending', value: stats.pendingProjects, color: '#A49B78' },
  ];

  const recentRegistrations = profiles.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Super Admin Overview
          </h1>
          <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
            Live platform telemetry queried directly from Supabase PostgreSQL.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadData} isLoading={loading}>
          <RefreshCw className="h-4 w-4" />
          Refresh Metrics
        </Button>
      </div>

      {/* KPIs */}
      {loadError && (
        <div className="rounded-xl border border-[#8F3232]/25 bg-[#FCECEC] dark:bg-rose-500/10 px-4 py-2.5 text-xs text-[#8F3232] dark:text-rose-300">
          Failed to load admin metrics: {loadError}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">{k.label}</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                  {k.value}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F3EC] dark:bg-white/[0.06]">
                <Icon className={`h-5 w-5 ${k.color}`} />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              User Registration Analytics
            </h2>
            <Badge variant="emerald">Live Data</Badge>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={regSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                <XAxis dataKey="date" stroke="#8A7E70" fontSize={11} tickLine={false} />
                <YAxis stroke="#8A7E70" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#3B3028',
                    border: '1px solid rgba(223,213,197,0.25)',
                    borderRadius: '12px',
                    color: '#EDE5D8',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="users" stroke="#A49B78" fill="#A49B78" fillOpacity={0.24} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              Module Activity Statistics
            </h2>
            <Activity className="h-4 w-4 text-[#A49B78]" />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moduleBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                <XAxis dataKey="name" stroke="#8A7E70" fontSize={11} tickLine={false} />
                <YAxis stroke="#8A7E70" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#3B3028',
                    border: '1px solid rgba(223,213,197,0.25)',
                    borderRadius: '12px',
                    color: '#EDE5D8',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" fill="#A49B78" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Project Verification Pie + Recent Registrations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
            Project Verification Status
          </h2>
          {stats.verifiedProjects + stats.pendingProjects === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[#6E6256] dark:text-[#D3C8B8]">
              No project submissions yet.
            </div>
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={projectPie} dataKey="value" nameKey="name" innerRadius={44} outerRadius={70}>
                    {projectPie.map((e) => (
                      <Cell key={e.name} fill={e.color} />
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
          )}
          <div className="flex justify-center gap-4 text-xs mt-2">
            <span className="text-[#2E5A38] dark:text-emerald-300">Verified: {stats.verifiedProjects}</span>
            <span className="text-[#7A591B] dark:text-amber-300">Pending: {stats.pendingProjects}</span>
          </div>
        </Card>

        <Card className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              Recent Registrations
            </h2>
            <Clock className="h-4 w-4 text-[#8A7E70]" />
          </div>
          {recentRegistrations.length === 0 ? (
            <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">No users registered yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentRegistrations.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-[#DFD5C5] dark:border-white/[0.08] bg-[#F7F3EC]/70 dark:bg-white/[0.02] px-4 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">{u.full_name}</p>
                    <p className="text-[#6E6256] dark:text-[#D3C8B8]">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={u.role === 'admin' ? 'cyan' : u.role === 'recruiter' ? 'blue' : 'emerald'}>
                      {u.role}
                    </Badge>
                    <span className="font-mono text-slate-400">
                      {new Date(u.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
