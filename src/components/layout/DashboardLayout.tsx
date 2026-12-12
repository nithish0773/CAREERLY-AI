import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  BarChart3,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FileSearch,
  FolderGit2,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareCode,
  Sparkles,
  Target,
  UserCircle2,
  Video,
  X,
} from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';

const STUDENT_NAV = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Resume Analyzer', to: '/dashboard/resume-analyzer', icon: FileSearch },
  { label: 'Job Recommendations', to: '/dashboard/job-recommendations', icon: Target },
  { label: 'Company & Skill Gap', to: '/dashboard/skill-gap', icon: Layers },
  { label: '5-Week Roadmap', to: '/dashboard/roadmap', icon: Compass },
  { label: 'Weekly Assessments', to: '/dashboard/assessments', icon: ClipboardCheck },
  { label: 'AI Mock Interview', to: '/dashboard/mock-interview', icon: MessageSquareCode },
  { label: 'Live Camera Interview', to: '/dashboard/live-interview', icon: Video },
  { label: 'Interview History', to: '/dashboard/interview-history', icon: History },
  { label: 'Skill Tracking', to: '/dashboard/skills', icon: Award },
  { label: 'AI Resume Builder', to: '/dashboard/resume-builder', icon: FileCheck2 },
  { label: 'Project Verification', to: '/dashboard/projects', icon: FolderGit2 },
  { label: 'Progress Tracker', to: '/dashboard/progress', icon: BarChart3 },
];

const PORTAL_NAV = [
  { label: 'Recruiter Portal', to: '/dashboard/recruiter', icon: Briefcase },
  { label: 'Profile & Settings', to: '/dashboard/profile', icon: UserCircle2 },
];

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Student';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleLogout = async () => {
    await signOut(() => navigate('/login', { replace: true }));
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#2E2620]">
      <div className="flex h-16 items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 px-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#3B3028]">
            <Sparkles className="h-4 w-4 text-[#A49B78]" />
          </div>
          {!collapsed && (
            <span className="font-display text-base font-bold tracking-tight text-[#3B3028] dark:text-[#EDE5D8] whitespace-nowrap">
              CAREERLY <span className="text-[#A49B78]">AI</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#6E6256] hover:bg-[#F7F3EC] dark:hover:bg-white/5 cursor-pointer"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8A7E70]">
              Student Workspace
            </p>
          )}
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all',
                    isActive
                      ? 'bg-[#A49B78] text-white shadow-sm'
                      : 'text-[#6E6256] dark:text-[#D3C8B8] hover:bg-[#F7F3EC] dark:hover:bg-white/5 hover:text-[#3B3028] dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>

        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8A7E70]">
              Portals & Account
            </p>
          )}
          {PORTAL_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all',
                    isActive
                      ? 'bg-[#A49B78] text-white shadow-sm'
                      : 'text-[#6E6256] dark:text-[#D3C8B8] hover:bg-[#F7F3EC] dark:hover:bg-white/5 hover:text-[#3B3028] dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#DFD5C5] dark:border-white/10 p-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl bg-[#F7F3EC] dark:bg-[#231D18] border border-[#DFD5C5] dark:border-white/10 p-2.5',
            collapsed && 'justify-center'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3B3028] text-xs font-bold text-[#EDE5D8]">
            {initials || 'ST'}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#6E6256] dark:text-[#A49B78]">
                {profile?.target_role || 'Set target role in Profile'}
              </p>
            </div>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="text-[#6E6256] hover:text-[#8F3232] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#EDE5D8] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8]">
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-[#DFD5C5] dark:border-white/10 transition-all duration-300 sticky top-0 h-screen',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        {SidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#3B3028]/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 border-r border-[#DFD5C5] dark:border-white/10 h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-[#6E6256] hover:bg-[#F7F3EC]"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#DFD5C5] dark:border-white/10 bg-[#EDE5D8]/90 dark:bg-[#231D18]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-white dark:bg-[#2E2620] text-[#3B3028] dark:text-[#EDE5D8]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="emerald">Authenticated Session</Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-white dark:bg-[#2E2620] px-3 py-1.5 text-xs">
              <Award className="h-3.5 w-3.5 text-[#A49B78]" />
              <span className="text-[#6E6256] dark:text-[#D3C8B8]">Target:</span>
              <span className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
                {profile?.target_company || 'Not set'} · {profile?.target_role || 'Not set'}
              </span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
