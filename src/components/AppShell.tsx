import { useState, type FormEvent, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Check,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Notification, User } from '../types/models';

interface AppShellProps {
  user: User;
  notifications: Notification[];
  currentPath: string;
  breadcrumb: string;
  darkMode?: boolean;
  onToggleTheme?: () => void;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  onMarkNotifRead: (id: string) => void;
  onMarkAllNotifsRead: () => void;
  onUserUpdated?: (user: User) => void;
  children: ReactNode;
}

export function AppShell({
  user,
  notifications,
  currentPath,
  breadcrumb,
  darkMode = false,
  onToggleTheme,
  onNavigate,
  onLogout,
  onMarkNotifRead,
  onMarkAllNotifsRead,
  onUserUpdated,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [reqRole, setReqRole] = useState<'business' | 'faculty'>('business');
  const [reqOrg, setReqOrg] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [reqStatus, setReqStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [reqError, setReqError] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems =
    user.role === 'admin'
      ? [
          { label: 'Admin Console', path: '/admin', Icon: ShieldCheck },
          { label: 'Public Home', path: '/', Icon: LayoutDashboard },
        ]
      : user.role === 'business'
      ? [
          { label: 'Recruiter & Partner Hub', path: '/business', Icon: Briefcase },
          { label: 'Public Home', path: '/', Icon: LayoutDashboard },
        ]
      : user.role === 'faculty'
      ? [
          { label: 'Faculty Portal', path: '/faculty', Icon: BookOpen },
          { label: 'Public Home', path: '/', Icon: LayoutDashboard },
        ]
      : [
          { label: 'Student Workspace', path: '/student', Icon: GraduationCap },
          { label: 'Public Home', path: '/', Icon: LayoutDashboard },
        ];

  const roleLabel =
    user.role === 'admin'
      ? 'University Admin'
      : user.role === 'business'
      ? 'Corporate Partner'
      : user.role === 'faculty'
      ? 'Faculty Mentor'
      : 'Student Talent';

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  async function handleRoleRequest(e: FormEvent) {
    e.preventDefault();
    setReqStatus('submitting');
    setReqError('');
    try {
      const res = await api.requestRoleUpgrade({
        requestedRole: reqRole,
        organizationOrDept: reqOrg,
        notes: reqNotes,
      });
      setReqStatus('done');
      if (onUserUpdated) onUserUpdated(res.user);
    } catch (err) {
      setReqStatus('error');
      setReqError(err instanceof Error ? err.message : 'Unable to send role request.');
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1623] text-[#1E293B] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#10243A] text-white border-r border-slate-800">
        <div className="px-6 py-5 border-b border-white/10">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-left flex items-center gap-2.5 text-base font-bold tracking-tight text-white hover:text-teal-200 transition-colors whitespace-nowrap"
          >
            <span className="w-7 h-7 rounded-md bg-[#2563EB] text-white flex items-center justify-center text-xs font-extrabold">
              IB
            </span>
            <span>DGU IndustryBridge</span>
          </button>
          <p className="text-xs text-slate-300 mt-1.5">{roleLabel}</p>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const active = currentPath === item.path;
            const Icon = item.Icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F9D92] text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {user.role === 'student' && (
            <button
              type="button"
              onClick={() => {
                setReqStatus('idle');
                setRoleModalOpen(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            >
              <UserCheck className="w-4 h-4 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
              <span>
                {user.requestedRole
                  ? `Requested: ${user.requestedRole}`
                  : 'Request Partner / Faculty Role'}
              </span>
            </button>
          )}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3 px-1">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-white/20 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {initials || 'IB'}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-300 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/20 transition-colors"
                aria-label="Toggle color theme"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/20 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Context Bar */}
        <header className="sticky top-0 z-30 bg-white dark:bg-[#10243A] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle workspace menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              {breadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 relative">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                aria-label="Toggle color theme"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-4 h-4 text-[#10243A] dark:text-blue-400" aria-hidden="true" />
              <span className="hidden sm:inline">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-[#0F9D92] text-white rounded">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    In-App Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onMarkAllNotifsRead()}
                      className="text-xs font-medium text-[#0F9D92] hover:underline inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-sm text-slate-500 dark:text-slate-400">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onMarkNotifRead(n.id);
                          setNotifOpen(false);
                          if (n.link) onNavigate(n.link);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors ${
                          n.read ? 'bg-white dark:bg-[#10243A]' : 'bg-teal-50/60 dark:bg-teal-950/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</p>
                          {!n.read && (
                            <span className="text-[11px] font-medium text-[#0F9D92] shrink-0">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.body}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#10243A] text-white px-4 py-4 space-y-2 border-b border-slate-800">
            <div className="pb-2 border-b border-white/10 flex items-center gap-3">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : null}
              <div>
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-slate-300">{roleLabel} · {user.email}</p>
              </div>
            </div>
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  onNavigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium hover:bg-white/10"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onLogout}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-200 hover:bg-white/10"
            >
              Sign out
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Role Upgrade Request Modal */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-req-title"
            className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 rounded-xl max-w-md w-full p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="role-req-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  Request Elevated Portal Access
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  New accounts start as Student Talent. Request Corporate Partner or Faculty verification below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reqStatus === 'done' ? (
              <div className="mt-5 p-4 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200">
                Your request for <strong>{reqRole}</strong> access has been sent to the University Admin for verification.
              </div>
            ) : (
              <form onSubmit={handleRoleRequest} className="mt-4 space-y-3">
                {reqError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2">
                    {reqError}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="req-role">
                    Requested Role
                  </label>
                  <select
                    id="req-role"
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value as 'business' | 'faculty')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  >
                    <option value="business">Corporate Recruiter / Business Partner</option>
                    <option value="faculty">University Faculty Mentor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="req-org">
                    Company or Academic Department
                  </label>
                  <input
                    id="req-org"
                    required
                    value={reqOrg}
                    onChange={(e) => setReqOrg(e.target.value)}
                    placeholder="e.g. School of Management / Acme Packaging"
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="req-notes">
                    Verification Notes
                  </label>
                  <textarea
                    id="req-notes"
                    rows={2}
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    placeholder="Brief details to help admin verify your role"
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRoleModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reqStatus === 'submitting'}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                  >
                    {reqStatus === 'submitting' ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
