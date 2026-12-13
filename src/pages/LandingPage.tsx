import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  Compass,
  Download,
  FileSearch,
  FileText,
  FolderGit2,
  Layers,
  MessageSquareCode,
  ShieldCheck,
  Smartphone,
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
    desc: 'Extract education, technical skills, soft skills, and projects into structured cards with an ATS-style score.',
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
    desc: 'Work through daily learning classes, practical exercises, and weekly assessments tailored to your gaps.',
    icon: Compass,
  },
  {
    step: '04',
    title: 'Verify & interview',
    desc: 'Practice resume-based and live camera mock interviews, track skills, and export your updated PDF resume.',
    icon: Award,
  },
];

const FEATURES = [
  {
    title: 'AI Resume Analyzer',
    desc: 'Parses PDF resumes into editable profile cards and surfaces strengths, weaknesses, and missing skills.',
    icon: FileText,
  },
  {
    title: 'Job Role Identification',
    desc: 'Recommends matching job roles backed directly by your resume evidence and career preferences.',
    icon: Target,
  },
  {
    title: 'Skill Gap Matrix',
    desc: 'Separates skills into Existing, Partial, and Missing with clear visual comparison charts.',
    icon: Layers,
  },
  {
    title: 'Five-Week Roadmap',
    desc: 'Structured weekly milestones, daily classes, AI lessons, and end-of-week assessments.',
    icon: TrendingUp,
  },
  {
    title: 'Project Verification',
    desc: 'Submit GitHub links and project artifacts; skills unlock as verified only when criteria are met.',
    icon: FolderGit2,
  },
  {
    title: 'AI Mock Interviews',
    desc: 'Six interview categories plus optional live camera mode with detailed rubric feedback.',
    icon: MessageSquareCode,
  },
  {
    title: 'AI Resume Builder',
    desc: 'Edit sections, accept grounded AI suggestions, manage version history, and export to PDF.',
    icon: Sparkles,
  },
  {
    title: 'Persistent Skill Tracker',
    desc: 'Track proficiency growth, assessment scores, and practical evidence across sessions.',
    icon: BarChart3,
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#EDE5D8] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8]">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-grid-pattern pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="grid gap-12 lg:grid-cols-12 items-center"
            >
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/careerly-home-logo.png"
                    alt="CAREERLY-AI"
                    className="h-14 w-14 sm:h-16 sm:w-16 object-contain shrink-0 select-none"
                  />
                  <Badge variant="purple" className="px-3.5 py-1 text-xs">
                    Your Skills. Your Roadmap. Your Future.
                  </Badge>
                </div>

                <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.06] text-[#3B3028] dark:text-[#EDE5D8]">
                  Your Career. Your Future. Powered by AI.
                </h1>

                <p className="text-base sm:text-lg text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed max-w-2xl">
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
                <Card glow className="p-2.5 bg-white dark:bg-[#2E2620]">
                  <div className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-[#231D18] p-5 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 pb-3.5">
                      <span className="text-xs font-mono text-[#6E6256] dark:text-[#D3C8B8]">
                        Readiness Telemetry (Sample)
                      </span>
                      <Badge variant="purple">Full Stack Track</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Career Readiness', value: '74%' },
                        { label: 'Resume Score', value: '81/100' },
                        { label: 'Verified Skills', value: '6 / 14' },
                        { label: 'Mock Interview', value: '78%' },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-white dark:bg-[#2E2620] p-3.5"
                        >
                          <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">{stat.label}</p>
                          <p className="mt-1 font-display text-2xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#3B3028] dark:text-[#EDE5D8] font-medium">
                          5-Week Sprint Completion
                        </span>
                        <span className="font-mono text-[#6E6256] dark:text-[#A49B78]">60%</span>
                      </div>
                      <ProgressBar value={60} color="purple" />
                    </div>
                  </div>
                </Card>
              </div>
            </motion.div>
          </div>
        </section>

        {/* PROJECT INTRODUCTION */}
        <section id="intro" className="py-20 border-t border-[#DFD5C5] dark:border-white/10 bg-white/55 dark:bg-[#28211B]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                  Built to turn college coursework into verifiable interview readiness.
                </h2>
                <p className="text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed max-w-xl">
                  Most students prepare without knowing which exact skills target companies expect,
                  which projects prove those skills, or how their answers hold up under technical
                  interview pressure.
                </p>
                <p className="text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed max-w-xl">
                  CAREERLY AI connects resume analysis, role-specific gap detection, a five-week
                  execution roadmap, weekly assessments, and mock interviews into one measurable
                  workspace.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                  <BarChart3 className="h-6 w-6 text-[#A49B78] mb-3" />
                  <h3 className="font-display font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                    Evidence-backed progress
                  </h3>
                  <p className="mt-1.5 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                    Skills advance only when backed by evaluated assessments and project submissions.
                  </p>
                </Card>
                <Card>
                  <Bot className="h-6 w-6 text-[#A49B78] mb-3" />
                  <h3 className="font-display font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                    Structured AI coaching
                  </h3>
                  <p className="mt-1.5 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                    Dynamic 5-week roadmaps and rubric-scored interview feedback.
                  </p>
                </Card>
                <Card>
                  <ShieldCheck className="h-6 w-6 text-[#A49B78] mb-3" />
                  <h3 className="font-display font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                    Protected student data
                  </h3>
                  <p className="mt-1.5 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                    Row-Level Security keeps resumes, assessments, and interviews private to you.
                  </p>
                </Card>
                <Card>
                  <Award className="h-6 w-6 text-[#A49B78] mb-3" />
                  <h3 className="font-display font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                    Versioned resume builder
                  </h3>
                  <p className="mt-1.5 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                    Save versions, review grounded AI suggestions, and export clean PDFs.
                  </p>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                How Careerly AI works
              </h2>
              <p className="mt-3 text-[#6E6256] dark:text-[#D3C8B8]">
                Four connected stages from initial resume upload to placement-ready profile.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} hoverable>
                    <span className="font-mono text-xs font-semibold text-[#A49B78]">
                      {item.step}
                    </span>
                    <div className="mt-3 mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F3EC] dark:bg-[#382E27] border border-[#DFD5C5] dark:border-white/10">
                      <Icon className="h-5 w-5 text-[#3B3028] dark:text-[#A49B78]" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                      {item.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* MAIN FEATURES */}
        <section id="features" className="py-20 bg-white/55 dark:bg-[#28211B] border-y border-[#DFD5C5] dark:border-white/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                Platform capabilities
              </h2>
              <p className="mt-3 text-[#6E6256] dark:text-[#D3C8B8]">
                Every module shares data so your progress stays synchronized.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card key={feat.title} hoverable>
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F3EC] dark:bg-[#382E27] border border-[#DFD5C5] dark:border-white/10 mb-4">
                      <Icon className="h-5 w-5 text-[#A49B78]" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                      {feat.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* FIVE-WEEK ROADMAP PREVIEW */}
        <section id="roadmap-preview" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                  Five-week personalized learning roadmap
                </h2>
                <p className="text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                  Generated from your specific skill gaps and target role. Track daily classes,
                  learning resources, practical exercises, and weekly assessments.
                </p>
                <div className="pt-2">
                  <Link to="/dashboard/roadmap">
                    <Button variant="outline">
                      Open Roadmap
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
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F3EC] dark:bg-[#382E27] border border-[#DFD5C5] dark:border-white/10 font-mono text-xs font-bold text-[#3B3028] dark:text-[#A49B78]">
                          W{wk.week}
                        </span>
                        <h4 className="font-display text-sm sm:text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                          {wk.title}
                        </h4>
                      </div>
                      <Badge
                        variant={
                          wk.status === 'completed'
                            ? 'emerald'
                            : wk.status === 'in_progress'
                              ? 'purple'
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
        <section id="interview-preview" className="py-20 bg-white/55 dark:bg-[#28211B] border-y border-[#DFD5C5] dark:border-white/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <Card glow className="space-y-5">
                  <div className="flex items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <Bot className="h-5 w-5 text-[#A49B78]" />
                      <span className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                        Mock Interview Session (Sample)
                      </span>
                    </div>
                    <Badge variant="emerald">Score: 84 / 100</Badge>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#F7F3EC] dark:bg-[#231D18] p-4 border border-[#DFD5C5] dark:border-white/10">
                      <p className="text-xs font-medium text-[#A49B78] mb-1">
                        Question 3 — Technical
                      </p>
                      <p className="text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8]">
                        How do you prevent race conditions when refreshing expired JWT access tokens
                        across concurrent API requests in a React frontend?
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#A49B78]/40 bg-[#A49B78]/10 p-4">
                      <p className="text-xs font-medium text-[#3B3028] dark:text-[#A49B78] mb-1">
                        Feedback & Suggested Improvement
                      </p>
                      <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                        Clear explanation of single-flight refresh promises and request queueing.
                        Mentioning refresh token rotation failure handling would raise this answer
                        above 90.
                      </p>
                    </div>
                  </div>
                </Card>
              </div>

              <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                  Interactive mock interviews, one question at a time
                </h2>
                <p className="text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                  Practice Technical, HR, Project-Based, Behavioral, Company-Specific, and
                  Situational rounds—or switch to optional Live Camera mode.
                </p>
                <div className="pt-2">
                  <Link to="/dashboard/mock-interview">
                    <Button>
                      Open Mock Interview
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS (CLEARLY LABELLED SAMPLE CONTENT) */}
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <Badge variant="amber" className="mb-3">
                Sample Student Stories (Demo Content)
              </Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                Designed for measurable placement outcomes
              </h2>
              <p className="mt-2 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
                These testimonials are clearly labelled sample illustrations for project
                demonstration.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((t) => (
                <Card key={t.name} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <Badge variant="purple">{t.score}</Badge>
                      <CheckCircle2 className="h-4 w-4 text-[#4E7A58]" />
                    </div>
                    <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                      “{t.quote}”
                    </p>
                  </div>
                  <div className="mt-6 border-t border-[#DFD5C5] dark:border-white/10 pt-4">
                    <p className="font-display text-sm font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                      {t.name}
                    </p>
                    <p className="text-xs text-[#6E6256] dark:text-[#A49B78]">{t.role}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* DOWNLOAD ANDROID APP SECTION */}
        <section id="download-app" className="py-16 border-t border-[#DFD5C5] dark:border-white/10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Card glow className="p-6 sm:p-10 bg-white dark:bg-[#2E2620]">
              <div className="grid gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <Badge variant="purple" className="inline-flex items-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5" />
                    Android APK · Direct Download
                  </Badge>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                    Download CAREERLY-AI App
                  </h2>
                  <p className="text-sm sm:text-base text-[#6E6256] dark:text-[#D3C8B8] leading-relaxed">
                    Take your personalized 5-week roadmap, AI Resume Scanner, skill tracking, and
                    mock interview preparation anywhere on Android.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <a href="/download/careerly-ai.apk" download="careerly-ai.apk">
                      <Button size="lg">
                        <Download className="h-4 w-4" />
                        Download Android APK
                      </Button>
                    </a>
                    <span className="text-xs font-mono text-[#6E6256] dark:text-[#A49B78]">
                      careerly-ai.apk · 23.2 MB
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC] dark:bg-[#231D18] p-5 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A49B78]">
                    Android APK Installation Steps
                  </p>
                  <ol className="space-y-2.5 text-sm text-[#3B3028] dark:text-[#EDE5D8]">
                    <li className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B3028] text-[11px] font-bold text-[#EDE5D8]">
                        1
                      </span>
                      <span>Download the APK.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B3028] text-[11px] font-bold text-[#EDE5D8]">
                        2
                      </span>
                      <span>Open the downloaded file.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B3028] text-[11px] font-bold text-[#EDE5D8]">
                        3
                      </span>
                      <span>Allow installation if Android asks.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3B3028] text-[11px] font-bold text-[#EDE5D8]">
                        4
                      </span>
                      <span>Install CAREERLY-AI.</span>
                    </li>
                  </ol>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <Card glow className="bg-[#3B3028] dark:bg-[#2E2620] text-[#EDE5D8] border-[#3B3028] px-6 py-14 sm:px-12 text-center">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Ready to build your career roadmap?
              </h2>
              <p className="mt-4 text-[#D3C8B8] max-w-xl mx-auto">
                Sign in to analyze your resume, benchmark target roles, follow your 5-week
                personalized sprint, and practice AI mock interviews.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link to="/dashboard">
                  <Button size="lg">
                    Open Student Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-[#A49B78]/50 bg-transparent text-[#EDE5D8] hover:bg-white/10"
                  >
                    Create Student Account
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
