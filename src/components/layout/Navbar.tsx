import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Sparkles, X, ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { ThemeToggle } from '../ui/ThemeToggle';

const NAV_LINKS = [
  { label: 'Introduction', href: '#intro' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Roadmap', href: '#roadmap-preview' },
  { label: 'Mock Interview', href: '#interview-preview' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#DFD5C5] dark:border-white/10 bg-[#EDE5D8]/90 dark:bg-[#231D18]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B3028] text-[#EDE5D8] shadow-sm transition-transform group-hover:scale-105">
            <Sparkles className="h-4.5 w-4.5 text-[#A49B78]" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-[#3B3028] dark:text-[#EDE5D8] leading-none">
              CAREERLY <span className="text-[#A49B78]">AI</span>
            </span>
            <span className="text-[10px] font-medium tracking-wider text-[#6E6256] dark:text-[#A49B78] uppercase mt-0.5">
              Career Readiness
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#6E6256] dark:text-[#D3C8B8] hover:text-[#3B3028] dark:hover:text-white transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Sign In
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button size="sm">
              Open Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-white dark:bg-[#2E2620] text-[#3B3028] dark:text-[#EDE5D8]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#DFD5C5] dark:border-white/10 bg-white dark:bg-[#2E2620] px-4 py-4 space-y-3">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-[#3B3028] dark:text-[#EDE5D8] hover:bg-[#F7F3EC] dark:hover:bg-white/5"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/login" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full">
                Sign In
              </Button>
            </Link>
            <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
              <Button className="w-full">Open Dashboard</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
