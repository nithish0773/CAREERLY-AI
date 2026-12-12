import { Link } from 'react-router-dom';
import { Sparkles, Code2, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#DFD5C5] dark:border-white/10 bg-[#E4DAC9] dark:bg-[#1C1713] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B3028]">
                <Sparkles className="h-4 w-4 text-[#A49B78]" />
              </div>
              <span className="font-display text-base font-bold text-[#3B3028] dark:text-[#EDE5D8]">
                CAREERLY <span className="text-[#A49B78]">AI</span>
              </span>
            </div>
            <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8] max-w-md">
              AI-Powered Personalized Career Preparation and Interview Readiness System.
              Your Skills. Your Roadmap. Your Future.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D2C6B2] dark:border-white/15 bg-white dark:bg-[#2E2620] px-3 py-1 text-xs text-[#6E6256] dark:text-[#D3C8B8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#A49B78]" />
              React, Vite, Supabase & Gemini AI
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B3028] dark:text-[#EDE5D8] mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
              <li>
                <Link to="/dashboard" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/dashboard/resume-analyzer" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  AI Resume Analyzer
                </Link>
              </li>
              <li>
                <Link to="/dashboard/roadmap" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  5-Week Roadmap
                </Link>
              </li>
              <li>
                <Link to="/dashboard/mock-interview" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  AI Mock Interview
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B3028] dark:text-[#EDE5D8] mb-3">
              Portals
            </h4>
            <ul className="space-y-2 text-sm text-[#6E6256] dark:text-[#D3C8B8]">
              <li>
                <Link to="/login" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  Student Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#3B3028] dark:hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
              <li>
                <a
                  href="#features"
                  className="inline-flex items-center gap-1.5 hover:text-[#3B3028] dark:hover:text-white transition-colors"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Platform Overview
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#D2C6B2] dark:border-white/10 pt-6 text-xs text-[#6E6256] dark:text-[#A49B78]">
          <p>© {new Date().getFullYear()} CAREERLY AI. All rights reserved.</p>
          <p>Your Skills. Your Roadmap. Your Future.</p>
        </div>
      </div>
    </footer>
  );
}
