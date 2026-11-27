import { useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus, Search, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type {
  AvailabilityStatus,
  LeadSource,
  LeadStage,
  ProjectStatus,
  SkillProficiency,
  WorkspaceSnapshot,
} from '../types/models';
import {
  calculateFinancialSnapshot,
  calculateValidationMetrics,
  filterStudents,
  formatINR,
  getCategoryDistribution,
  getWeeklyProjectTrends,
  LEAD_SOURCES,
  PROJECT_STATUSES,
  STANDARD_SKILLS,
} from '../utils/domain';
import { StatusBadge } from './StatusBadge';

interface AdminDashboardProps {
  workspace: WorkspaceSnapshot;
  onRefresh: () => Promise<void>;
  onNavigate: (path: string) => void;
}

type AdminTab = 'analytics' | 'projects' | 'students' | 'interviews' | 'leads' | 'governance';

const DONUT_COLORS = ['#10243A', '#2563EB', '#0F9D92', '#64748B', '#F59E0B', '#6366F1'];

export function AdminDashboard({
  workspace,
  onRefresh,
  onNavigate,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('analytics');

  // Project filter
  const [projectStatusFilter, setProjectStatusFilter] = useState<ProjectStatus | 'All'>('All');

  // Student Talent filter state (Feature B)
  const [stuSearch, setStuSearch] = useState('');
  const [stuSkill, setStuSkill] = useState('All');
  const [stuProf, setStuProf] = useState<SkillProficiency | 'All'>('All');
  const [stuAvail, setStuAvail] = useState<AvailabilityStatus | 'All'>('All');

  // Editable Financial Snapshot assumptions
  const [assumptions, setAssumptions] = useState(workspace.financialAssumptions);
  const [savingFin, setSavingFin] = useState(false);

  // Add Lead form
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadForm, setLeadForm] = useState({
    businessName: '',
    contactName: '',
    phone: '',
    source: 'Direct outreach' as LeadSource,
    stage: 'Contacted' as LeadStage,
    notes: '',
  });

  // Add Customer Discovery Interview form
  const [showIntForm, setShowIntForm] = useState(false);
  const [intForm, setIntForm] = useState({
    businessName: '',
    date: new Date().toISOString().slice(0, 10),
    problemType: '',
    currentWorkaround: '',
    frequency: 'Monthly',
    willingnessToPay: 'Yes' as 'Yes' | 'Maybe' | 'No',
    priceRangeMentioned: '',
    trustConcerns: '',
  });

  const metrics = calculateValidationMetrics({
    businessesCount: workspace.businesses.length,
    projects: workspace.projects,
    charters: workspace.charters,
    feedbacks: workspace.feedbacks,
    leads: workspace.leads,
    interviews: workspace.interviews,
  });

  const financialSnap = calculateFinancialSnapshot(assumptions);
  const weeklyTrends = getWeeklyProjectTrends(workspace.projects);
  const categoryDist = getCategoryDistribution(workspace.projects);
  const pendingRoleRequests = (workspace.roleRequests || []).filter((r) => r.status === 'Pending');

  const filteredProjects =
    projectStatusFilter === 'All'
      ? workspace.projects
      : workspace.projects.filter((p) => p.status === projectStatusFilter);

  const filteredStudents = filterStudents(workspace.students, {
    searchQuery: stuSearch,
    skill: stuSkill,
    proficiency: stuProf,
    availability: stuAvail,
  });

  async function saveAssumptions(e: FormEvent) {
    e.preventDefault();
    setSavingFin(true);
    try {
      await api.updateFinancialAssumptions(assumptions);
      await onRefresh();
    } finally {
      setSavingFin(false);
    }
  }

  async function handleAddLead(e: FormEvent) {
    e.preventDefault();
    await api.createLead(leadForm);
    setLeadForm({
      businessName: '',
      contactName: '',
      phone: '',
      source: 'Direct outreach',
      stage: 'Contacted',
      notes: '',
    });
    setShowLeadForm(false);
    await onRefresh();
  }

  async function handleUpdateLeadStage(id: string, stage: LeadStage) {
    await api.updateLead(id, { stage });
    await onRefresh();
  }

  async function handleAddInterview(e: FormEvent) {
    e.preventDefault();
    await api.createInterview(intForm);
    setIntForm({
      businessName: '',
      date: new Date().toISOString().slice(0, 10),
      problemType: '',
      currentWorkaround: '',
      frequency: 'Monthly',
      willingnessToPay: 'Yes',
      priceRangeMentioned: '',
      trustConcerns: '',
    });
    setShowIntForm(false);
    await onRefresh();
  }

  async function handleRoleChange(userId: string, role: 'student' | 'business' | 'faculty') {
    await api.adminUpdateUserRole(userId, role);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243A] dark:text-white">
            University Admin Command Center
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Manual team matching, 30-day validation metrics, unit economics, discovery log, and user role governance.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Seeded baseline records are tagged <span className="font-semibold">Sample Baseline</span> vs live user submissions.
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg w-fit" role="tablist">
        {[
          { id: 'analytics', label: 'Analytics & Financials' },
          { id: 'projects', label: `Projects & Matching (${workspace.projects.length})` },
          { id: 'students', label: `Student Talent (${workspace.students.length})` },
          { id: 'interviews', label: `Discovery Log (${workspace.interviews.length})` },
          { id: 'leads', label: `Leads & Bookings (${workspace.leads.length})` },
          { id: 'governance', label: `Users & Roles (${pendingRoleRequests.length} pending)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id as AdminTab)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-white dark:bg-[#10243A] text-[#10243A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS & FINANCIAL SNAPSHOT */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          {/* 30-Day Experiment KPI Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Businesses Registered / Leads</p>
              <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
                {metrics.businessesRegistered} / {metrics.totalLeads}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {metrics.qualifiedLeads} qualified · {metrics.proposalsSent} proposals
              </p>
            </div>

            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Paid Pilots Secured (Target: 2)</p>
              <p className="text-2xl font-bold font-mono text-[#0F9D92] mt-1 tabular-nums">
                {metrics.paidPilotsSecured} / 2
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {metrics.pilotsCompleted} pilot{metrics.pilotsCompleted === 1 ? '' : 's'} delivered
              </p>
            </div>

            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Value &amp; Commission</p>
              <p className="text-2xl font-bold font-mono text-[#2563EB] dark:text-blue-400 mt-1 tabular-nums">
                {formatINR(metrics.totalProjectValue)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                Comm: {formatINR(metrics.commissionEarned)} · Payouts: {formatINR(metrics.studentPayouts)}
              </p>
            </div>

            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Feedback &amp; NPS</p>
              <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
                {metrics.avgUsefulness !== null ? `${metrics.avgUsefulness}/5` : '—'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                On-time: {metrics.onTimePct !== null ? `${metrics.onTimePct}%` : '—'} · Repeat:{' '}
                {metrics.repeatInterestPct !== null ? `${metrics.repeatInterestPct}%` : '—'} · NPS:{' '}
                {metrics.avgNps !== null ? metrics.avgNps : '—'}
              </p>
            </div>
          </div>

          {/* Charts Row 1: Funnel + Weekly Project Trends Line Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                Project Conversion Funnel
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Submitted → Matched → Charter Approved → Delivered → Paid
              </p>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.funnel} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Projects"
                      fill="#10243A"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                Weekly Pilot Velocity Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                New business briefs submitted vs active/paid projects per week
              </p>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyTrends} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="projects"
                      name="Submitted"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="activeOrPaid"
                      name="Active / Paid"
                      stroke="#0F9D92"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2: Category Donut + Lead Source Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                Project Category Distribution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Breakdown across Market Research, Dashboards, Financial &amp; Competitor Studies
              </p>
              <div className="h-64 mt-4 grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryDist}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={3}
                      isAnimationActive={false}
                    >
                      {categoryDist.map((entry, idx) => (
                        <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 text-xs">
                  {categoryDist.map((entry, idx) => (
                    <div key={entry.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="truncate text-slate-700 dark:text-slate-300">{entry.name}</span>
                      </div>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                Lead Source Performance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Outreach channels vs paid pilot conversions
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                      <th className="py-2 font-semibold">Channel</th>
                      <th className="py-2 font-semibold text-right">Leads</th>
                      <th className="py-2 font-semibold text-right">Qualified</th>
                      <th className="py-2 font-semibold text-right">Paid Pilots</th>
                      <th className="py-2 font-semibold text-right">Conv %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums font-mono">
                    {metrics.leadSourceBreakdown.map((row) => (
                      <tr key={row.source}>
                        <td className="py-2.5 font-sans font-medium text-slate-800 dark:text-slate-200">{row.source}</td>
                        <td className="py-2.5 text-right text-slate-700 dark:text-slate-300">{row.leads}</td>
                        <td className="py-2.5 text-right text-slate-700 dark:text-slate-300">{row.qualified}</td>
                        <td className="py-2.5 text-right font-semibold text-[#0F9D92]">
                          {row.conversions}
                        </td>
                        <td className="py-2.5 text-right text-slate-700 dark:text-slate-300">{row.conversionRatePct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Financial Snapshot (Editable Assumptions) */}
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                  Financial Snapshot &amp; Break-Even Calculator
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Edit unit-economics assumptions from your Venture Plan to test monthly break-even.
                </p>
              </div>
            </div>

            <form onSubmit={saveAssumptions} className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fin-avg" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Avg Project Value (INR)
                  </label>
                  <input
                    id="fin-avg"
                    type="number"
                    min={0}
                    step={500}
                    value={assumptions.avgProjectValue}
                    onChange={(e) =>
                      setAssumptions({ ...assumptions, avgProjectValue: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="fin-comm" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Commission (%)
                  </label>
                  <input
                    id="fin-comm"
                    type="number"
                    min={0}
                    max={100}
                    value={assumptions.commissionPct}
                    onChange={(e) =>
                      setAssumptions({ ...assumptions, commissionPct: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="fin-var" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Variable Cost / Project (INR)
                  </label>
                  <input
                    id="fin-var"
                    type="number"
                    min={0}
                    step={50}
                    value={assumptions.variableCostPerProject}
                    onChange={(e) =>
                      setAssumptions({
                        ...assumptions,
                        variableCostPerProject: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="fin-fix" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Monthly Fixed Cost (INR)
                  </label>
                  <input
                    id="fin-fix"
                    type="number"
                    min={0}
                    step={500}
                    value={assumptions.monthlyFixedCost}
                    onChange={(e) =>
                      setAssumptions({ ...assumptions, monthlyFixedCost: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2 flex items-end justify-between gap-4">
                  <div className="flex-1">
                    <label htmlFor="fin-proj" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Projected Projects / Month
                    </label>
                    <input
                      id="fin-proj"
                      type="number"
                      min={0}
                      value={assumptions.projectedMonthlyProjects}
                      onChange={(e) =>
                        setAssumptions({
                          ...assumptions,
                          projectedMonthlyProjects: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingFin}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 whitespace-nowrap"
                  >
                    {savingFin ? 'Saving...' : 'Save Assumptions'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Revenue / Project</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(financialSnap.revenuePerProject)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Contribution / Project</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(financialSnap.contributionPerProject)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Monthly Revenue</span>
                  <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
                    {formatINR(financialSnap.monthlyRevenue)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Operating Surplus / Deficit</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      financialSnap.monthlyOperatingSurplus >= 0
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {formatINR(financialSnap.monthlyOperatingSurplus)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">Break-Even Volume</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {financialSnap.breakEvenProjectsPerMonth !== null
                      ? `${financialSnap.breakEvenProjectsPerMonth} projects/month`
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: PROJECTS & MANUAL MATCHING */}
      {tab === 'projects' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#10243A] dark:text-white">All Projects Pipeline</h2>
            <select
              aria-label="Filter projects by status"
              value={projectStatusFilter}
              onChange={(e) => setProjectStatusFilter(e.target.value as ProjectStatus | 'All')}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg bg-white"
            >
              <option value="All">All Statuses</option>
              {PROJECT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            {filteredProjects.map((p) => (
              <div
                key={p.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-white">{p.businessName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(p.budgetMin)}–{formatINR(p.budgetMax)}
                    </span>
                    {p.isSampleData && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[11px] text-slate-400">Sample Baseline</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Required: {p.requiredSkills.join(', ')} · Assigned: {p.assignedStudentIds.length} student(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <StatusBadge status={p.status} />
                  <button
                    type="button"
                    onClick={() => onNavigate(`/projects/${p.id}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10243A] dark:bg-[#2563EB] rounded-lg hover:bg-[#173f73]"
                  >
                    <span>{p.assignedStudentIds.length === 0 ? 'Match Team' : 'Manage'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STUDENT TALENT DATABASE */}
      {tab === 'students' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
              <input
                aria-label="Search students"
                value={stuSearch}
                onChange={(e) => setStuSearch(e.target.value)}
                placeholder="Search name, enrollment, skills..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
            </div>
            <select
              aria-label="Filter by skill"
              value={stuSkill}
              onChange={(e) => setStuSkill(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
            >
              <option value="All">All Skills</option>
              {STANDARD_SKILLS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by proficiency"
              value={stuProf}
              onChange={(e) => setStuProf(e.target.value as SkillProficiency | 'All')}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
            >
              <option value="All">Any Proficiency</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <select
              aria-label="Filter by availability"
              value={stuAvail}
              onChange={(e) => setStuAvail(e.target.value as AvailabilityStatus | 'All')}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
            >
              <option value="All">All Availability</option>
              <option value="Available">Available</option>
              <option value="Busy">Busy</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStudents.map((stu) => (
              <div
                key={stu.id}
                className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{stu.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {stu.enrollmentNumber} · {stu.programBatch}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      stu.availabilityStatus === 'Available' ? 'text-[#0F9D92]' : 'text-amber-600'
                    }`}
                  >
                    {stu.availabilityStatus} · {stu.weeklyHours}h/wk
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  {stu.skills.map((s) => `${s.name} (${s.proficiency})`).join(' · ')}
                </p>
                {stu.pastProjects && <p className="text-xs text-slate-600 dark:text-slate-300">{stu.pastProjects}</p>}
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {stu.email} {stu.phone ? `· ${stu.phone}` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMER DISCOVERY LOG */}
      {tab === 'interviews' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#10243A] dark:text-white">Customer Discovery Interviews</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track Selaqui &amp; Dehradun SME conversations, workarounds, pricing willingness, and trust concerns.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIntForm(!showIntForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log Interview</span>
            </button>
          </div>

          {showIntForm && (
            <form
              onSubmit={handleAddInterview}
              className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <input
                required
                placeholder="Business Name"
                value={intForm.businessName}
                onChange={(e) => setIntForm({ ...intForm, businessName: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                type="date"
                value={intForm.date}
                onChange={(e) => setIntForm({ ...intForm, date: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                required
                placeholder="Problem Type"
                value={intForm.problemType}
                onChange={(e) => setIntForm({ ...intForm, problemType: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                placeholder="Current Workaround"
                value={intForm.currentWorkaround}
                onChange={(e) => setIntForm({ ...intForm, currentWorkaround: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                placeholder="Frequency (e.g. Monthly)"
                value={intForm.frequency}
                onChange={(e) => setIntForm({ ...intForm, frequency: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <select
                aria-label="Willingness to pay"
                value={intForm.willingnessToPay}
                onChange={(e) =>
                  setIntForm({
                    ...intForm,
                    willingnessToPay: e.target.value as 'Yes' | 'Maybe' | 'No',
                  })
                }
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              >
                <option value="Yes">Willing to Pay: Yes</option>
                <option value="Maybe">Willing to Pay: Maybe</option>
                <option value="No">Willing to Pay: No</option>
              </select>
              <input
                placeholder="Price Range Mentioned (INR)"
                value={intForm.priceRangeMentioned}
                onChange={(e) => setIntForm({ ...intForm, priceRangeMentioned: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                placeholder="Trust Concerns"
                value={intForm.trustConcerns}
                onChange={(e) => setIntForm({ ...intForm, trustConcerns: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIntForm(false)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                >
                  Save Interview
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                  <th className="p-3 font-semibold">Business</th>
                  <th className="p-3 font-semibold">Date</th>
                  <th className="p-3 font-semibold">Problem Type</th>
                  <th className="p-3 font-semibold">Current Workaround</th>
                  <th className="p-3 font-semibold">Freq.</th>
                  <th className="p-3 font-semibold">WTP</th>
                  <th className="p-3 font-semibold">Price Range</th>
                  <th className="p-3 font-semibold">Trust Concerns</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {workspace.interviews.map((iv) => (
                  <tr key={iv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">{iv.businessName}</td>
                    <td className="p-3 font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {iv.date}
                    </td>
                    <td className="p-3 text-slate-700 dark:text-slate-200">{iv.problemType}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{iv.currentWorkaround}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{iv.frequency}</td>
                    <td className="p-3 font-semibold text-slate-800 dark:text-white">{iv.willingnessToPay}</td>
                    <td className="p-3 font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                      {iv.priceRangeMentioned}
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{iv.trustConcerns}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: LEADS & BOOKINGS */}
      {tab === 'leads' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#10243A] dark:text-white">Lead Source Tracker</h2>
            <button
              type="button"
              onClick={() => setShowLeadForm(!showLeadForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Lead</span>
            </button>
          </div>

          {showLeadForm && (
            <form
              onSubmit={handleAddLead}
              className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              <input
                required
                placeholder="Business Name"
                value={leadForm.businessName}
                onChange={(e) => setLeadForm({ ...leadForm, businessName: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                required
                placeholder="Contact Name"
                value={leadForm.contactName}
                onChange={(e) => setLeadForm({ ...leadForm, contactName: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <input
                placeholder="Phone / WhatsApp"
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <select
                aria-label="Lead source"
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value as LeadSource })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Lead stage"
                value={leadForm.stage}
                onChange={(e) => setLeadForm({ ...leadForm, stage: e.target.value as LeadStage })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              >
                {['Contacted', 'Qualified', 'Proposal Sent', 'Paid Pilot', 'Completed'].map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                placeholder="Notes"
                value={leadForm.notes}
                onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLeadForm(false)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                >
                  Save Lead
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                  <th className="p-3 font-semibold">Business</th>
                  <th className="p-3 font-semibold">Contact</th>
                  <th className="p-3 font-semibold">Source</th>
                  <th className="p-3 font-semibold">Stage</th>
                  <th className="p-3 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {workspace.leads.map((l) => (
                  <tr key={l.id}>
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">{l.businessName}</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      {l.contactName} {l.phone ? `· ${l.phone}` : ''}
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{l.source}</td>
                    <td className="p-3">
                      <select
                        aria-label={`Stage for ${l.businessName}`}
                        value={l.stage}
                        onChange={(e) => handleUpdateLeadStage(l.id, e.target.value as LeadStage)}
                        className="px-2 py-1 text-xs border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded bg-white"
                      >
                        {['Contacted', 'Qualified', 'Proposal Sent', 'Paid Pilot', 'Completed'].map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{l.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {workspace.discoveryBookings.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-[#10243A] dark:text-white">
                15-Minute Discussion Requests ({workspace.discoveryBookings.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {workspace.discoveryBookings.map((b) => (
                  <div key={b.id} className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{b.businessName}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {b.contactName} · {b.phone} · {b.email}
                    </p>
                    <p className="text-xs font-medium text-[#0F9D92] mt-1">{b.preferredSlot}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{b.topic}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: USER ROLE GOVERNANCE & INDUSTRY PARTNERSHIPS */}
      {tab === 'governance' && (
        <div className="space-y-6">
          {pendingRoleRequests.length > 0 && (
            <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#10243A] dark:text-white">
                  Pending Role Upgrade Requests ({pendingRoleRequests.length})
                </h2>
              </div>
              <div className="space-y-2">
                {pendingRoleRequests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-700 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {req.userName} ({req.userEmail})
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Requested: <strong>{req.requestedRole}</strong> · {req.organizationOrDept}
                        {req.notes ? ` · ${req.notes}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleRoleChange(
                          req.userId,
                          req.requestedRole === 'faculty' ? 'faculty' : 'business'
                        )
                      }
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F9D92] rounded-lg hover:bg-teal-700 shrink-0"
                    >
                      Approve {req.requestedRole}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                Platform User Directory &amp; Role Management ({(workspace.usersDirectory || []).length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Assign Student, Corporate Partner, or Faculty access. Admin privileges remain strictly protected.
              </p>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                  <th className="p-3 font-semibold">User</th>
                  <th className="p-3 font-semibold">Email</th>
                  <th className="p-3 font-semibold">Auth Method</th>
                  <th className="p-3 font-semibold">Assigned Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(workspace.usersDirectory || []).map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">{u.name}</td>
                    <td className="p-3 font-mono text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300 capitalize">
                      {u.authProvider === 'firebase-google'
                        ? 'Google (Firebase)'
                        : u.authProvider || 'local'}
                    </td>
                    <td className="p-3">
                      {u.role === 'admin' ? (
                        <span className="font-semibold text-[#2563EB] dark:text-blue-400">Admin (Locked)</span>
                      ) : (
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as 'student' | 'business' | 'faculty')
                          }
                          className="px-2 py-1 text-xs border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded"
                        >
                          <option value="student">Student</option>
                          <option value="business">Business / Recruiter</option>
                          <option value="faculty">Faculty</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-base font-bold text-[#10243A] dark:text-white mb-3">
              Registered Industry Partnerships ({workspace.businesses.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {workspace.businesses.map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F5F8FC] dark:bg-slate-900 space-y-1"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{b.businessName}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {b.ownerName} · {b.location}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{b.industry}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
