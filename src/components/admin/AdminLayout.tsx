import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  Database,
  FileSearch,
  FolderCheck,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareCode,
  ScrollText,
  Settings,
  ShieldCheck,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Badge } from '../ui/Badge';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Recruiters', to: '/admin/recruiters', icon: Briefcase },
  { label: 'Resumes', to: '/admin/resumes', icon: FileSearch },
  { label: 'Skills', to: '/admin/skills', icon: Award },
  { label: 'Career Roadmaps', to: '/admin/roadmaps', icon: Compass },
  { label: 'Mock Interviews', to: '/admin/interviews', icon: MessageSquareCode },
  { label: 'Project Verification', to: '/admin/projects', icon: FolderCheck },
  { label: 'AI Management', to: '/admin/ai', icon: Bot },
  { label: 'Feature Control', to: '/admin/features', icon: Sliders },
  { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
  { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
  { label: 'Database Overview', to: '/admin/database', icon: Database },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ScrollText },
  { label: 'Admin Settings', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut(() => navigate('/login', { replace: true }));
  };

  const SidebarBody = (
    <div className="flex h-full flex-col bg-[#080B16] text-slate-200 border-r border-white/[0.07]">
      <div className="flex h-16 items-center gap-2.5 border-b border-white/[0.07] px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
          <ShieldCheck className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-white truncate">CAREERLY AI</p>
          <p className="text-[10px] font-medium text-emerald-400 uppercase tracking-wider">
            Super Admin
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all',
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.07] p-3">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {profile?.full_name || 'Admin'}
            </p>
            <p className="truncate text-[10px] text-slate-400">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#0B0F1E] text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarBody}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/65" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarBody}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 dark:border-white/[0.07] bg-white/85 dark:bg-[#080B16]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="emerald">
              <Activity className="h-3 w-3" />
              Control Center Active
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            {profile?.is_super_admin && <Badge variant="cyan">Super Admin</Badge>}
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
