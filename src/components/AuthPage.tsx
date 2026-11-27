import { useState, type FormEvent } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  GraduationCap,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  auth,
  getFirebaseAuthErrorMessage,
  googleProvider,
  isFirebaseConfigured,
  missingFirebaseEnvVars,
} from '../lib/firebase';
import type { User } from '../types/models';
import { validateEmailFormat } from '../utils/domain';

interface AuthPageProps {
  initialRole?: 'business' | 'student' | 'faculty';
  onAuthSuccess: (user: User) => void;
  onNavigate: (path: string) => void;
}

export function AuthPage({
  initialRole = 'student',
  onAuthSuccess,
  onNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [role, setRole] = useState<'business' | 'student'>(
    initialRole === 'business' ? 'business' : 'student'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState<'Selaqui' | 'Other Dehradun'>('Selaqui');
  const [industry, setIndustry] = useState('');
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [programBatch, setProgramBatch] = useState('MBA · Batch 2025–27');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleGoogleContinue() {
    setError('');
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setError(
        `Firebase web configuration is incomplete. Missing environment variables: ${missingFirebaseEnvVars.join(', ')}.`
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const idToken = await credential.user.getIdToken();
      const user = await api.loginWithFirebaseToken(idToken);
      onAuthSuccess(user);
    } catch (err) {
      setError(getFirebaseAuthErrorMessage(err));
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!validateEmailFormat(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await api.login(email, password)
          : await api.signup({
              name,
              email,
              password,
              role,
              businessName,
              phone,
              location,
              industry,
              enrollmentNumber,
              programBatch,
            });
      onAuthSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(demoRole: 'business' | 'student' | 'faculty' | 'admin') {
    setError('');
    setLoading(true);
    try {
      const user = await api.demoLogin(demoRole);
      onAuthSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] dark:bg-[#0B1623] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-lg w-full mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#10243A] dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to DGU IndustryBridge</span>
        </button>

        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
            <h1 className="text-2xl font-bold text-[#10243A] dark:text-white">
              Welcome to IndustryBridge.
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              One platform. Multiple opportunities. A stronger connection between academia and industry.
            </p>
          </div>

          {/* Official-Style Google Sign-In Button (Firebase Auth) */}
          <div className="mt-5">
            <button
              type="button"
              onClick={handleGoogleContinue}
              disabled={googleLoading || loading}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-white text-slate-800 border border-slate-300 shadow-sm hover:bg-slate-50 active:bg-slate-100 transition-all text-sm font-semibold disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" aria-hidden="true" />
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              <span>{googleLoading ? 'Connecting with Google...' : 'Continue with Google'}</span>
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center mt-2">
              Supports any valid Google account (including @gmail.com and @dgu.ac.in).
            </p>
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Or use email &amp; password
            </span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1E3A5F] text-[#10243A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#1E3A5F] text-[#10243A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Select Account Role
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        role === 'student'
                          ? 'border-[#0F9D92] bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4" aria-hidden="true" />
                      <span>Student</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('business')}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        role === 'business'
                          ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/40 text-[#10243A] dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Briefcase className="w-4 h-4" aria-hidden="true" />
                      <span>Corporate / Business</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    Faculty &amp; University Admin roles can be requested after sign-in and verified by an administrator.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-name">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    placeholder={role === 'business' ? 'Owner or Recruiter Name' : 'Student Full Name'}
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-email">
                Email Address (Gmail, University, or Corporate)
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                placeholder="you@gmail.com or name@company.in"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                placeholder="Minimum 6 characters"
              />
            </div>

            {mode === 'signup' && role === 'business' && (
              <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-biz">
                    Organization / Business Name
                  </label>
                  <input
                    id="auth-biz"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                    placeholder="e.g. Himalayan Nutraceuticals Pvt Ltd"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-loc">
                      Location
                    </label>
                    <select
                      id="auth-loc"
                      value={location}
                      onChange={(e) => setLocation(e.target.value as 'Selaqui' | 'Other Dehradun')}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                    >
                      <option value="Selaqui">Selaqui</option>
                      <option value="Other Dehradun">Other Dehradun</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-phone">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="auth-phone"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="+91 98..."
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-ind">
                    Industry
                  </label>
                  <input
                    id="auth-ind"
                    required
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                    placeholder="e.g. Packaging, Pharma, Retail"
                  />
                </div>
              </div>
            )}

            {mode === 'signup' && role === 'student' && (
              <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-enr">
                      Enrollment No.
                    </label>
                    <input
                      id="auth-enr"
                      required
                      value={enrollmentNumber}
                      onChange={(e) => setEnrollmentNumber(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="DGU25MBA..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-sphone">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="auth-sphone"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                      placeholder="+91 90..."
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="auth-batch">
                    Program &amp; Batch
                  </label>
                  <input
                    id="auth-batch"
                    required
                    value={programBatch}
                    onChange={(e) => setProgramBatch(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#10243A] dark:bg-[#2563EB] rounded-lg hover:bg-[#173f73] dark:hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          {/* Instant Demo Switcher */}
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
              Instant Demo Accounts (Seeded Baseline Data)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('student')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#0F9D92]" aria-hidden="true" />
                <span>Demo Student</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('business')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Briefcase className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Demo Business</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('faculty')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#0F9D92]" aria-hidden="true" />
                <span>Demo Faculty</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('admin')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#10243A] dark:text-blue-400" aria-hidden="true" />
                <span>Demo Admin</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
