/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AdminDashboard } from './components/AdminDashboard';
import { AppShell } from './components/AppShell';
import { AuthPage } from './components/AuthPage';
import { BusinessDashboard } from './components/BusinessDashboard';
import { CharterPage } from './components/CharterPage';
import { FacultyDashboard } from './components/FacultyDashboard';
import { FeedbackPage } from './components/FeedbackPage';
import { LandingPage } from './components/LandingPage';
import { ProjectDetailPage } from './components/ProjectDetailPage';
import { StudentDashboard } from './components/StudentDashboard';
import { api } from './lib/api';
import { auth, isFirebaseConfigured } from './lib/firebase';
import type { User, WorkspaceSnapshot } from './types/models';

export default function App() {
  const [route, setRoute] = useState<string>(() => {
    const path = window.location.pathname + window.location.search;
    return path || '/';
  });
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [booting, setBooting] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ib_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [publicSummary, setPublicSummary] = useState<{
    stats: {
      activeStudents: number;
      partnerBusinesses: number;
      projectsCompletedOrActive: number;
      workshopsScheduled?: number;
    };
    testimonials: { id: string; businessName: string; testimonial: string; usefulness: number; onTime: boolean }[];
  }>({
    stats: { activeStudents: 6, partnerBusinesses: 3, projectsCompletedOrActive: 4, workshopsScheduled: 4 },
    testimonials: [],
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('ib_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const navigate = useCallback((nextPath: string) => {
    window.history.pushState({}, '', nextPath);
    setRoute(nextPath);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadWorkspace = useCallback(async () => {
    const snap = await api.getWorkspace();
    setWorkspace(snap);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const pub = await api.getPublicSummary().catch(() => null);
        if (active && pub) setPublicSummary(pub);

        if (isFirebaseConfigured && auth) {
          await auth.authStateReady();
          if (auth.currentUser) {
            const idToken = await auth.currentUser.getIdToken();
            const verifiedUser = await api.loginWithFirebaseToken(idToken);
            if (active) {
              setUser(verifiedUser);
              await loadWorkspace();
            }
            return;
          }
        }

        // Fall back to HttpOnly cookie session for local/demo accounts
        const me = await api.me().catch(() => null);
        if (active && me?.user) {
          setUser(me.user);
          await loadWorkspace();
        }
      } catch {
        // Not signed in yet
      } finally {
        if (active) setBooting(false);
      }
    }
    init();

    let unsubscribe = () => {};
    if (isFirebaseConfigured && auth) {
      unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (!fbUser) {
          setUser((prev) => {
            if (prev?.authProvider === 'firebase-google') {
              setWorkspace(null);
              return null;
            }
            return prev;
          });
        }
      });
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadWorkspace]);

  const [pathname, search] = route.split('?');
  const params = new URLSearchParams(search || '');

  async function handleAuthSuccess(loggedInUser: User) {
    setUser(loggedInUser);
    await loadWorkspace();
    if (loggedInUser.role === 'admin') {
      navigate('/admin');
    } else if (loggedInUser.role === 'faculty') {
      navigate('/faculty');
    } else if (loggedInUser.role === 'business') {
      const intent = params.get('intent');
      navigate(intent === 'post' ? '/business?new=1' : '/business');
    } else {
      navigate('/student');
    }
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setWorkspace(null);
    navigate('/');
  }

  async function handleMarkNotifRead(id: string) {
    await api.markNotificationRead(id);
    await loadWorkspace();
  }

  async function handleMarkAllNotifsRead() {
    await api.markAllNotificationsRead();
    await loadWorkspace();
  }

  const toggleTheme = () => setDarkMode((prev) => !prev);

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1623] flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Loading DGU IndustryBridge...</p>
      </div>
    );
  }

  if (pathname === '/' || pathname === '') {
    return (
      <LandingPage
        currentUser={user}
        publicStats={publicSummary.stats}
        testimonials={publicSummary.testimonials}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/auth') {
    const rawRole = params.get('role');
    const initialRole =
      rawRole === 'business' ? 'business' : rawRole === 'faculty' ? 'faculty' : 'student';
    return (
      <AuthPage
        initialRole={initialRole}
        onAuthSuccess={handleAuthSuccess}
        onNavigate={navigate}
      />
    );
  }

  // Protected routes
  if (!user || !workspace) {
    return (
      <AuthPage
        initialRole="student"
        onAuthSuccess={handleAuthSuccess}
        onNavigate={navigate}
      />
    );
  }

  // Project Detail / Charter / Feedback sub-routes
  const charterMatch = pathname.match(/^\/projects\/([^/]+)\/charter$/);
  if (charterMatch) {
    const projectId = charterMatch[1];
    return (
      <AppShell
        user={user}
        notifications={workspace.notifications}
        currentPath={pathname}
        breadcrumb={`Projects / ${projectId} / Charter`}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
        onUserUpdated={setUser}
      >
        <CharterPage
          projectId={projectId}
          user={user}
          workspace={workspace}
          onRefresh={loadWorkspace}
          onNavigate={navigate}
        />
      </AppShell>
    );
  }

  const feedbackMatch = pathname.match(/^\/projects\/([^/]+)\/feedback$/);
  if (feedbackMatch) {
    const projectId = feedbackMatch[1];
    return (
      <AppShell
        user={user}
        notifications={workspace.notifications}
        currentPath={pathname}
        breadcrumb={`Projects / ${projectId} / Feedback`}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
        onUserUpdated={setUser}
      >
        <FeedbackPage
          projectId={projectId}
          user={user}
          workspace={workspace}
          onRefresh={loadWorkspace}
          onNavigate={navigate}
        />
      </AppShell>
    );
  }

  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const projectId = projectMatch[1];
    return (
      <AppShell
        user={user}
        notifications={workspace.notifications}
        currentPath={pathname}
        breadcrumb={`Projects / ${projectId}`}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
        onUserUpdated={setUser}
      >
        <ProjectDetailPage
          projectId={projectId}
          user={user}
          workspace={workspace}
          onRefresh={loadWorkspace}
          onNavigate={navigate}
        />
      </AppShell>
    );
  }

  const homeForRole =
    user.role === 'admin'
      ? '/admin'
      : user.role === 'business'
      ? '/business'
      : user.role === 'faculty'
      ? '/faculty'
      : '/student';

  // Role-based route protection for Dashboards
  if (pathname === '/admin') {
    if (user.role !== 'admin') {
      return (
        <AppShell
          user={user}
          notifications={workspace.notifications}
          currentPath={pathname}
          breadcrumb="Access Restricted"
          darkMode={darkMode}
          onToggleTheme={toggleTheme}
          onNavigate={navigate}
          onLogout={handleLogout}
          onMarkNotifRead={handleMarkNotifRead}
          onMarkAllNotifsRead={handleMarkAllNotifsRead}
          onUserUpdated={setUser}
        >
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Admin Access Only</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Your account role is {user.role}. Redirect to your workspace below.
            </p>
            <button
              type="button"
              onClick={() => navigate(homeForRole)}
              className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg"
            >
              Go to My Workspace
            </button>
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell
        user={user}
        notifications={workspace.notifications}
        currentPath="/admin"
        breadcrumb="University Admin / Command Center"
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
        onUserUpdated={setUser}
      >
        <AdminDashboard workspace={workspace} onRefresh={loadWorkspace} onNavigate={navigate} />
      </AppShell>
    );
  }

  if (pathname === '/faculty' || (user.role === 'faculty' && pathname !== '/student' && pathname !== '/business')) {
    if (user.role !== 'faculty' && user.role !== 'admin') {
      return (
        <AppShell
          user={user}
          notifications={workspace.notifications}
          currentPath={pathname}
          breadcrumb="Access Restricted"
          darkMode={darkMode}
          onToggleTheme={toggleTheme}
          onNavigate={navigate}
          onLogout={handleLogout}
          onMarkNotifRead={handleMarkNotifRead}
          onMarkAllNotifsRead={handleMarkAllNotifsRead}
          onUserUpdated={setUser}
        >
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Faculty Portal Access Only</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Your current role is {user.role}. Request Faculty verification from your sidebar if needed.
            </p>
            <button
              type="button"
              onClick={() => navigate(homeForRole)}
              className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg"
            >
              Go to My Workspace
            </button>
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell
        user={user}
        notifications={workspace.notifications}
        currentPath="/faculty"
        breadcrumb="Faculty Portal / Collaborations & Mentorship"
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
        onUserUpdated={setUser}
      >
        <FacultyDashboard user={user} workspace={workspace} onRefresh={loadWorkspace} />
      </AppShell>
    );
  }

  if (pathname === '/business' || (user.role === 'business' && pathname !== '/student')) {
    if (user.role !== 'business' && user.role !== 'admin') {
      return (
        <AppShell
          user={user}
          notifications={workspace.notifications}
          currentPath="/student"
          breadcrumb="Student Workspace"
          darkMode={darkMode}
          onToggleTheme={toggleTheme}
          onNavigate={navigate}
          onLogout={handleLogout}
          onMarkNotifRead={handleMarkNotifRead}
          onMarkAllNotifsRead={handleMarkAllNotifsRead}
          onUserUpdated={setUser}
        >
          <StudentDashboard
            user={user}
            workspace={workspace}
            onRefresh={loadWorkspace}
            onNavigate={navigate}
          />
        </AppShell>
      );
    }

    return (
      <AppShell
        user={user}
        notifications={workspace.notifications}
        currentPath="/business"
        breadcrumb="Corporate Recruiter & Partner Portal"
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onLogout={handleLogout}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
        onUserUpdated={setUser}
      >
        <BusinessDashboard
          user={user}
          workspace={workspace}
          defaultOpenNew={params.get('new') === '1'}
          onRefresh={loadWorkspace}
          onNavigate={navigate}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      user={user}
      notifications={workspace.notifications}
      currentPath="/student"
      breadcrumb="Student Workspace"
      darkMode={darkMode}
      onToggleTheme={toggleTheme}
      onNavigate={navigate}
      onLogout={handleLogout}
      onMarkNotifRead={handleMarkNotifRead}
      onMarkAllNotifsRead={handleMarkAllNotifsRead}
      onUserUpdated={setUser}
    >
      <StudentDashboard
        user={user}
        workspace={workspace}
        onRefresh={loadWorkspace}
        onNavigate={navigate}
      />
    </AppShell>
  );
}
