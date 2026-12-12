import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FolderGit2,
  Link2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

interface ProjectAssignment {
  id: string;
  week: string;
  title: string;
  skillsToVerify: string[];
  requirements: string[];
  status: 'Verified' | 'Needs Revision' | 'Not Submitted';
  githubUrl?: string;
  feedback?: {
    strengths: string[];
    missing: string[];
    suggestion: string;
  };
}

const SAMPLE_PROJECTS: ProjectAssignment[] = [
  {
    id: 'p1',
    week: 'Week 2',
    title: 'Responsive Job Tracker Frontend',
    skillsToVerify: ['React', 'TypeScript', 'Tailwind CSS'],
    requirements: [
      'Responsive grid & mobile drawer layout',
      'TypeScript strict interfaces for job records',
      'Client-side search & status filter controls',
    ],
    status: 'Verified',
    githubUrl: 'https://github.com/sample-student/job-tracker-ui',
    feedback: {
      strengths: [
        'Clean component separation and typed props',
        'Accessible keyboard navigation across filter tabs',
      ],
      missing: [],
      suggestion: 'Consider adding unit tests for filter edge cases.',
    },
  },
  {
    id: 'p2',
    week: 'Week 3',
    title: 'Secured REST API with Role Guards',
    skillsToVerify: ['Node.js', 'REST APIs', 'JWT Auth'],
    requirements: [
      'Input schema validation on POST/PUT routes',
      'Protected routes returning 401/403 appropriately',
      'README with setup & endpoint documentation',
    ],
    status: 'Needs Revision',
    githubUrl: 'https://github.com/sample-student/task-api',
    feedback: {
      strengths: ['Well-structured Express router and error middleware'],
      missing: ['Missing 403 role guard test on admin-only endpoint'],
      suggestion: 'Add role-check middleware and document sample curl requests in README.',
    },
  },
  {
    id: 'p3',
    week: 'Week 4',
    title: 'PostgreSQL Schema & RLS Integration',
    skillsToVerify: ['PostgreSQL', 'Row-Level Security'],
    requirements: [
      'Normalized tables with foreign keys & indexes',
      'RLS policies isolating student private records',
      'Seed script or migration SQL included',
    ],
    status: 'Not Submitted',
  },
];

export function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectAssignment[]>(SAMPLE_PROJECTS);
  const [selectedId, setSelectedId] = useState<string>('p3');
  const [repoInput, setRepoInput] = useState('');
  const [fileName, setFileName] = useState('');
  const [formMsg, setFormMsg] = useState('');

  const active = projects.find((p) => p.id === selectedId) ?? projects[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim().startsWith('https://github.com/')) {
      setFormMsg('Please enter a valid GitHub repository URL starting with https://github.com/.');
      return;
    }
    setProjects((prev) =>
      prev.map((p) =>
        p.id === active.id ? { ...p, githubUrl: repoInput.trim() } : p
      )
    );
    setFormMsg('Submission recorded in Phase 1 UI preview. AI verification runs in Phase 6.');
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
            Project Verification
          </h1>
          <Badge variant="amber">UI Preview · Phase 6 AI Eval</Badge>
        </div>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Skills are marked verified only when submitted projects satisfy all verification criteria.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Assignment List */}
        <div className="lg:col-span-5 space-y-3">
          {projects.map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => {
                setSelectedId(proj.id);
                setRepoInput(proj.githubUrl ?? '');
                setFormMsg('');
              }}
              className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                proj.id === active.id
                  ? 'border-[#A49B78] bg-[#A49B78]/15 dark:bg-[#A49B78]/20'
                  : 'border-[#DFD5C5] dark:border-white/[0.08] bg-[#FFFFFF] dark:bg-[#2E2620] hover:border-[#A49B78]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-xs text-[#A49B78]">{proj.week}</span>
                <Badge
                  variant={
                    proj.status === 'Verified'
                      ? 'emerald'
                      : proj.status === 'Needs Revision'
                        ? 'amber'
                        : 'neutral'
                  }
                >
                  {proj.status}
                </Badge>
              </div>
              <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                {proj.title}
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {proj.skillsToVerify.map((sk) => (
                  <Badge key={sk} variant="purple">
                    {sk}
                  </Badge>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* Assignment Detail & Submission */}
        <Card className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD5C5] dark:border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <FolderGit2 className="h-5 w-5 text-[#A49B78]" />
              <h2 className="font-display text-lg font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                {active.title}
              </h2>
            </div>
            <Badge
              variant={
                active.status === 'Verified'
                  ? 'emerald'
                  : active.status === 'Needs Revision'
                    ? 'amber'
                    : 'neutral'
              }
            >
              {active.status}
            </Badge>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6256] dark:text-[#D3C8B8] mb-2.5">
              Verification Criteria
            </h3>
            <ul className="space-y-2 text-sm text-[#3B3028] dark:text-[#EDE5D8]">
              {active.requirements.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#A49B78] shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#DFD5C5] dark:border-white/10 pt-4">
            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1.5">
                GitHub Repository URL
              </label>
              <div className="relative">
                <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A7E70]" />
                <input
                  type="url"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="https://github.com/username/project-repo"
                  className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] pl-10 pr-4 py-2.5 text-sm focus:border-[#A49B78] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3B3028] dark:text-[#EDE5D8] mb-1.5">
                Optional Project Archive (.zip / .pdf)
              </label>
              <label className="flex items-center justify-between rounded-xl border border-dashed border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC]/60 dark:bg-white/[0.02] px-4 py-2.5 text-xs text-[#6E6256] dark:text-[#D3C8B8] cursor-pointer hover:border-[#A49B78]">
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-[#A49B78]" />
                  {fileName || 'Attach supporting project file'}
                </span>
                <input
                  type="file"
                  accept=".zip,.pdf"
                  className="hidden"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
                />
              </label>
            </div>

            {formMsg && (
              <p className="text-xs text-[#A49B78] font-medium">{formMsg}</p>
            )}

            <Button type="submit">Submit for Verification</Button>
          </form>

          {active.feedback && (
            <div className="rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-white/[0.02] p-4 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                Evaluation Feedback (Sample)
              </h3>
              <div className="space-y-1.5 text-xs text-[#2E5A38] dark:text-emerald-300">
                {active.feedback.strengths.map((s) => (
                  <p key={s} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    {s}
                  </p>
                ))}
              </div>
              {active.feedback.missing.length > 0 && (
                <div className="space-y-1.5 text-xs text-[#7A591B] dark:text-amber-300">
                  {active.feedback.missing.map((m) => (
                    <p key={m} className="flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {m}
                    </p>
                  ))}
                </div>
              )}
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">
                Suggestion: {active.feedback.suggestion}
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
