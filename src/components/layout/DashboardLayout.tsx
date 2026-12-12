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
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 dark:border-white/[0.06] px-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE]">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          {!collapsed && (
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              CAREERLY <span className="text-[#8B5CF6]">AI</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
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
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-gradient-to-r from-[#8B5CF6]/15 to-[#3B82F6]/10 text-[#8B5CF6] dark:text-white border border-purple-500/25 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>

        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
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
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-gradient-to-r from-[#8B5CF6]/15 to-[#3B82F6]/10 text-[#8B5CF6] dark:text-white border border-purple-500/25'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Bottom User Card */}
      <div className="border-t border-slate-200/80 dark:border-white/[0.06] p-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] p-2.5',
            collapsed && 'justify-center'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#8B5CF6] to-[#22D3EE] text-xs font-bold text-white">
            {initials || 'ST'}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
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
              className="text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#080B16] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#0B0F1E] transition-all duration-300 sticky top-0 h-screen',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 bg-white dark:bg-[#0B0F1E] border-r border-slate-200 dark:border-white/10 h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 dark:border-white/[0.07] bg-white/80 dark:bg-[#080B16]/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <Badge variant="emerald">Authenticated Session</Badge>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-3 py-1.5 text-xs">
              <Award className="h-3.5 w-3.5 text-[#22D3EE]" />
              <span className="text-slate-500 dark:text-slate-400">Target:</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {profile?.target_company || 'Not set'} · {profile?.target_role || 'Not set'}
              </span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        {/* Page Container with Smooth Transition */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
