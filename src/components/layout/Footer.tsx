import { Link } from 'react-router-dom';
import { Sparkles, Code2, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#060913] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6]">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                CAREERLY <span className="text-[#8B5CF6]">AI</span>
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              AI-Powered Personalized Career Preparation and Interview Readiness System.
              Your Skills. Your Roadmap. Your Future.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22D3EE]" />
              Engineering Mini-Project · React, Vite, Supabase & Gemini AI
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/dashboard" className="hover:text-purple-500 transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/dashboard/resume-analyzer" className="hover:text-purple-500 transition-colors">
                  AI Resume Analyzer
                </Link>
              </li>
              <li>
                <Link to="/dashboard/roadmap" className="hover:text-purple-500 transition-colors">
                  5-Week Roadmap
                </Link>
              </li>
              <li>
                <Link to="/dashboard/mock-interview" className="hover:text-purple-500 transition-colors">
                  AI Mock Interview
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Portals
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/login" className="hover:text-purple-500 transition-colors">
                  Student Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-purple-500 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/dashboard/recruiter" className="hover:text-purple-500 transition-colors">
                  Recruiter Portal
                </Link>
              </li>
              <li>
                <a
                  href="#features"
                  className="inline-flex items-center gap-1.5 hover:text-purple-500 transition-colors"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Architecture Overview
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200 dark:border-white/[0.06] pt-6 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} CAREERLY AI. Built for Engineering Mini-Project Demonstration.</p>
          <p>Phase 1 · UI & Design System</p>
        </div>
      </div>
    </footer>
  );
}
