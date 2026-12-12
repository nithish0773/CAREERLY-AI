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
import { Award, CheckCircle2, FolderGit2, TrendingUp } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import {
  LEARNING_PROGRESS_SERIES,
  SAMPLE_STUDENT,
} from '../../data/mockDashboardData';

const SKILL_SPLIT = [
  { name: 'Verified Skills', value: SAMPLE_STUDENT.verifiedSkills, color: '#22D3EE' },
  {
    name: 'Pending Verification',
    value: SAMPLE_STUDENT.totalSkills - SAMPLE_STUDENT.verifiedSkills,
    color: '#8B5CF6',
  },
];

const INTERVIEW_TREND = [
  { session: 'Session 1', score: 62 },
  { session: 'Session 2', score: 71 },
  { session: 'Session 3', score: 79 },
  { session: 'Session 4', score: 84 },
];

export function ProgressTrackerPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Career Progress Tracker
          </h1>
          <Badge variant="amber">Sample Analytics Preview</Badge>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Consolidated view of verified skills, project verification status, interview scores, and
          overall readiness.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Overall Readiness</span>
            <TrendingUp className="h-4 w-4 text-[#8B5CF6]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#8B5CF6]">
            {SAMPLE_STUDENT.careerReadinessScore}%
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Skills Verified</span>
            <Award className="h-4 w-4 text-[#22D3EE]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#22D3EE]">
            {SAMPLE_STUDENT.verifiedSkills} / {SAMPLE_STUDENT.totalSkills}
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Projects Verified</span>
            <FolderGit2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-display text-3xl font-bold text-emerald-400">
            {SAMPLE_STUDENT.completedProjects} / {SAMPLE_STUDENT.totalProjects}
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Interview Avg</span>
            <CheckCircle2 className="h-4 w-4 text-[#3B82F6]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3B82F6]">
            {SAMPLE_STUDENT.interviewPerformance}%
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Learning & Readiness Progression
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={LEARNING_PROGRESS_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="readiness"
                  name="Readiness %"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Skills Verified vs Pending
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={SKILL_SPLIT}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {SKILL_SPLIT.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-5 text-xs">
            {SKILL_SPLIT.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-600 dark:text-slate-300">
                  {item.name} ({item.value})
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
          Mock Interview Score Trend
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={INTERVIEW_TREND}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="session" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111827',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="score" name="Score / 100" fill="#22D3EE" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
