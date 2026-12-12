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
  { name: 'Verified Skills', value: SAMPLE_STUDENT.verifiedSkills, color: '#A49B78' },
  {
    name: 'Pending Verification',
    value: SAMPLE_STUDENT.totalSkills - SAMPLE_STUDENT.verifiedSkills,
    color: '#3B3028',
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Career Progress Tracker
          </h1>
          <Badge variant="amber">Sample Analytics Preview</Badge>
        </div>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Consolidated view of verified skills, project verification status, interview scores, and
          overall readiness.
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
            {SAMPLE_STUDENT.careerReadinessScore}%
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Skills Verified</span>
            <Award className="h-4 w-4 text-[#3B3028] dark:text-[#EDE5D8]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            {SAMPLE_STUDENT.verifiedSkills} / {SAMPLE_STUDENT.totalSkills}
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Projects Verified</span>
            <FolderGit2 className="h-4 w-4 text-[#4E7A58]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#4E7A58]">
            {SAMPLE_STUDENT.completedProjects} / {SAMPLE_STUDENT.totalProjects}
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">Interview Avg</span>
            <CheckCircle2 className="h-4 w-4 text-[#A49B78]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            {SAMPLE_STUDENT.interviewPerformance}%
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
            Learning & Readiness Progression
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={LEARNING_PROGRESS_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(164,155,120,0.22)" />
                <XAxis dataKey="week" stroke="#8A7E70" fontSize={12} tickLine={false} />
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
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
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
          <div className="flex justify-center gap-5 text-xs">
            {SKILL_SPLIT.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[#6E6256] dark:text-[#D3C8B8]">
                  {item.name} ({item.value})
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4">
          Mock Interview Score Trend
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={INTERVIEW_TREND}>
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
              <Bar dataKey="score" name="Score / 100" fill="#A49B78" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
