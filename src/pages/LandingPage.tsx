import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  FileSearch,
  FileText,
  FolderGit2,
  Layers,
  MessageSquareCode,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SAMPLE_TESTIMONIALS, WEEKLY_ROADMAP_PREVIEW } from '../data/mockDashboardData';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Upload your resume',
    desc: 'Extract education, technical skills, and projects into structured cards with an ATS-style score.',
    icon: FileSearch,
  },
  {
    step: '02',
    title: 'Pick a target role',
    desc: 'Benchmark your current skills against companies like Amazon, Google, TCS, Infosys, or custom roles.',
    icon: Building2,
  },
  {
    step: '03',
    title: 'Follow your 5-week sprint',
    desc: 'Work through daily tasks, practical exercises, and weekly assignments tailored to your gaps.',
    icon: Compass,
  },
  {
    step: '04',
    title: 'Verify & interview',
    desc: 'Submit real projects for verification, practice AI mock interviews, and export your updated resume.',
    icon: Award,
  },
];

const FEATURES = [
  {
    title: 'AI Resume Analyzer',
    desc: 'Parses PDF resumes into editable profile cards and surfaces strengths, weaknesses, and missing skills.',
    icon: FileText,
    color: 'text-[#8B5CF6]',
    bg: 'bg-[#8B5CF6]/10',
  },
  {
    title: 'Company & Role Targeting',
    desc: 'Select preset companies and engineering roles or define custom targets with transparent benchmarks.',
    icon: Target,
    color: 'text-[#3B82F6]',
    bg: 'bg-[#3B82F6]/10',
  },
  {
    title: 'Skill Gap Matrix',
    desc: 'Separates skills into Strong, Basic, Missing, and Recommended with clear comparison charts.',
    icon: Layers,
    color: 'text-[#22D3EE]',
    bg: 'bg-[#22D3EE]/10',
  },
  {
    title: 'Five-Week Roadmap',
    desc: 'Structured weekly milestones, daily checklists, and curated learning resources.',
    icon: TrendingUp,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    title: 'Project Verification',
    desc: 'Submit GitHub links and project artifacts; skills unlock as verified only when criteria are met.',
    icon: FolderGit2,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    title: 'AI Mock Interviews',
    desc: 'One-question-at-a-time Technical, HR, Company, and Role interviews scored out of 100.',
    icon: MessageSquareCode,
    color: 'text-[#8B5CF6]',
    bg: 'bg-[#8B5CF6]/10',
  },
  {
    title: 'Auto Resume Update',
    desc: 'Syncs verified skills and completed projects into a clean, downloadable PDF resume.',
    icon: Sparkles,
    color: 'text-[#22D3EE]',
    bg: 'bg-[#22D3EE]/10',
  },
  {
    title: 'Recruiter Portal',
    desc: 'Authorized recruiters filter candidates by verified skills, completed projects, and readiness.',
    icon: Briefcase,
    color: 'text-[#3B82F6]',
    bg: 'bg-[#3B82F6]/10',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#080B16] text-slate-900 dark:text-slate-100">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-grid-pattern pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-gradient-to-r from-[#8B5CF6]/20 via-[#3B82F6]/15 to-[#22D3EE]/15 blur-[120px]" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="grid gap-12 lg:grid-cols-12 items-center"
            >
              <div className="lg:col-span-7 space-y-6">
                <Badge variant="purple" className="px-3 py-1 text-xs">
                  Your Skills. Your Roadmap. Your Future.
                </Badge>

                <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.06] text-slate-900 dark:text-white">
                  Your Career. Your Future. Powered by AI.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Discover your skill gaps, follow a personalized learning roadmap, verify your
                  abilities and become interview-ready.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link to="/dashboard">
                    <Button size="lg" className="px-7">
                      Get Started
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <a href="#features">
                    <Button variant="outline" size="lg">
                      Explore Features
                    </Button>
                  </a>
                </div>
              </div>

              {/* Hero Telemetry Console */}
              <div className="lg:col-span-5">
                <Card glow className="p-2 bg-white/80 dark:bg-[#111827]/90 backdrop-blur-xl">
                  <div className="rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-[#080B16] p-5 space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.06] pb-3.5">
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        Readiness Telemetry (Sample)
                      </span>
                      <Badge variant="cyan">Full Stack Track</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Career Readiness', value: '74%', color: 'text-[#8B5CF6]' },
                        { label: 'Resume Score', value: '81/100', color: 'text-[#3B82F6]' },
                        { label: 'Verified Skills', value: '6 / 14', color: 'text-[#22D3EE]' },
                        { label: 'Mock Interview', value: '78%', color: 'text-emerald-400' },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#111827] p-3.5"
                        >
                          <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                          <p className={`mt-1 font-display text-2xl font-bold ${stat.color}`}>
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                          5-Week Sprint Completion
                        </span>
                        <span className="font-mono text-[#22D3EE]">60%</span>
                      </div>
                      <ProgressBar value={60} color="cyan" />
                    </div>
                  </div>
                </Card>
              </div>
            </motion.div>
          </div>
        </section>

        {/* PROJECT INTRODUCTION */}
        <section id="intro" className="py-20 border-t border-slate-200/70 dark:border-white/[0.06]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                  Built to turn college coursework into verifiable interview readiness.
                </h2>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Most students prepare without knowing which exact skills target companies expect,
                  which projects prove those skills, or how their answers hold up under technical
                  interview pressure.
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  CAREERLY AI connects resume analysis, role-specific gap detection, a five-week
                  execution roadmap, project verification, and mock interviews into a single
                  measurable system.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                  <BarChart3 className="h-6 w-6 text-[#8B5CF6] mb-3" />
                  <h3 className="font-display font-semibold text-slate-900 dark:text-white">
                    Verified skill proof
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Skills are only marked verified after passing project submission criteria.
                  </p>
                </Card>
                <Card>
                  <Bot className="h-6 w-6 text-[#22D3EE] mb-3" />
                  <h3 className="font-display font-semibold text-slate-900 dark:text-white">
                    Structured AI coaching
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Dynamic roadmaps and one-question-at-a-time interview scoring.
                  </p>
                </Card>
                <Card>
                  <ShieldCheck className="h-6 w-6 text-[#3B82F6] mb-3" />
                  <h3 className="font-display font-semibold text-slate-900 dark:text-white">
                    Protected student data
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Role-based access ensures recruiters only view authorized candidate metrics.
                  </p>
                </Card>
                <Card>
                  <Award className="h-6 w-6 text-emerald-400 mb-3" />
                  <h3 className="font-display font-semibold text-slate-900 dark:text-white">
                    Auto-updated resume
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Verified skills and completed projects sync directly to a downloadable PDF.
                  </p>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-20 bg-slate-100/60 dark:bg-[#0B0F1E]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                How Careerly AI works
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Four connected stages from initial resume upload to placement-ready profile.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} className="relative">
                    <span className="font-mono text-xs font-semibold text-[#8B5CF6]">
                      {item.step}
                    </span>
                    <div className="mt-3 mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6]/15 to-[#3B82F6]/15 border border-purple-500/20">
                      <Icon className="h-5 w-5 text-[#8B5CF6] dark:text-[#22D3EE]" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* MAIN FEATURES */}
        <section id="features" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                Platform capabilities
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Every module shares data so your progress stays synchronized.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card key={feat.title}>
                    <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${feat.bg} mb-4`}>
                      <Icon className={`h-5 w-5 ${feat.color}`} />
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feat.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* FIVE-WEEK ROADMAP PREVIEW */}
        <section id="roadmap-preview" className="py-20 bg-slate-100/60 dark:bg-[#0B0F1E]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                  Five-week personalized learning roadmap
                </h2>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Generated from your specific skill gaps and target role. Track daily tasks,
                  learning resources, practical exercises, and weekly project assignments.
                </p>
                <div className="pt-2">
                  <Link to="/dashboard/roadmap">
                    <Button variant="outline">
                      Open Roadmap UI
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                {WEEKLY_ROADMAP_PREVIEW.map((wk) => (
                  <Card key={wk.week} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/15 font-mono text-xs font-bold text-[#8B5CF6]">
                          W{wk.week}
                        </span>
                        <h4 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                          {wk.title}
                        </h4>
                      </div>
                      <Badge
                        variant={
                          wk.status === 'completed'
                            ? 'emerald'
                            : wk.status === 'in_progress'
                              ? 'cyan'
                              : 'neutral'
                        }
                      >
                        {wk.tasksDone}/{wk.totalTasks} tasks
                      </Badge>
                    </div>
                    <ProgressBar
                      value={wk.progress}
                      color={wk.status === 'completed' ? 'emerald' : 'purple'}
                    />
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* AI MOCK INTERVIEW PREVIEW */}
        <section id="interview-preview" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <Card glow className="space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.06] pb-4">
                    <div className="flex items-center gap-2.5">
                      <Bot className="h-5 w-5 text-[#22D3EE]" />
                      <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        Mock Interview Session (Sample)
                      </span>
                    </div>
                    <Badge variant="emerald">Score: 84 / 100</Badge>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-xl bg-slate-100 dark:bg-white/[0.04] p-4">
                      <p className="text-xs font-medium text-[#8B5CF6] mb-1">
                        Question 3 — Technical
                      </p>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        How do you prevent race conditions when refreshing expired JWT access tokens
                        across concurrent API requests in a React frontend?
                      </p>
                    </div>

                    <div className="rounded-xl border border-purple-500/20 bg-purple-500/[0.06] p-4">
                      <p className="text-xs font-medium text-[#22D3EE] mb-1">
                        Feedback & Suggested Improvement
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Clear explanation of single-flight refresh promises and request queueing.
                        Mentioning refresh token rotation failure handling would raise this answer
                        above 90.
                      </p>
                    </div>
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                  Interactive mock interviews, one question at a time
                </h2>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Switch between Technical, HR, Company-Specific, and Role-Specific modes. Submit
                  written responses and review scores out of 100 alongside suggested stronger
                  answers.
                </p>
                <div className="pt-2">
                  <Link to="/dashboard/mock-interview">
                    <Button>
                      Open Mock Interview UI
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS (CLEARLY LABELLED SAMPLE CONTENT) */}
        <section className="py-20 bg-slate-100/60 dark:bg-[#0B0F1E]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <Badge variant="amber" className="mb-3">
                Sample Student Stories (Demo Content)
              </Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                Designed for measurable placement outcomes
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                These testimonials are clearly labelled sample illustrations for project
                demonstration.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((t) => (
                <Card key={t.name} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <Badge variant="cyan">{t.score}</Badge>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      “{t.quote}”
                    </p>
                  </div>
                  <div className="mt-6 border-t border-slate-200 dark:border-white/[0.06] pt-4">
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {t.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] p-[1px] shadow-2xl shadow-purple-500/20">
              <div className="rounded-[23px] bg-white dark:bg-[#0B0F1E] px-6 py-14 sm:px-12 text-center">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                  Explore the Careerly AI workspace
                </h2>
                <p className="mt-4 text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                  Inspect the Student Dashboard, Resume Analyzer, Skill Gap Matrix, Five-Week
                  Roadmap, Project Verification, and Mock Interview interfaces.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                  <Link to="/dashboard">
                    <Button size="lg">
                      Open Student Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="outline" size="lg">
                      Create Student Account
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
