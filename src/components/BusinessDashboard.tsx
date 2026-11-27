import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  FileCheck2,
  MessageSquareHeart,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AvailabilityStatus,
  SkillProficiency,
  User,
  WorkspaceSnapshot,
} from '../types/models';
import {
  calculateStudentSkillScore,
  filterStudents,
  formatINR,
  getCategoryDistribution,
  getSkillDemandStats,
  STANDARD_SKILLS,
} from '../utils/domain';
import { BusinessProblemForm } from './BusinessProblemForm';
import { ProjectStepper, StatusBadge } from './StatusBadge';

interface BusinessDashboardProps {
  user: User;
  workspace: WorkspaceSnapshot;
  defaultOpenNew?: boolean;
  onRefresh: () => Promise<void>;
  onNavigate: (path: string) => void;
}

type BusinessTab = 'projects' | 'talent' | 'analytics';

const DONUT_COLORS = ['#10243A', '#2563EB', '#0F9D92', '#64748B', '#F59E0B'];

export function BusinessDashboard({
  user,
  workspace,
  defaultOpenNew = false,
  onRefresh,
  onNavigate,
}: BusinessDashboardProps) {
  const [tab, setTab] = useState<BusinessTab>('projects');
  const [showNewForm, setShowNewForm] = useState(defaultOpenNew);

  // Talent Discovery filters
  const [searchQuery, setSearchQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('All');
  const [profFilter, setProfFilter] = useState<SkillProficiency | 'All'>('All');
  const [availFilter, setAvailFilter] = useState<AvailabilityStatus | 'All'>('All');
  const [onlyShortlisted, setOnlyShortlisted] = useState(false);

  const myBusiness = workspace.businesses[0];
  const shortlistedSet = new Set(myBusiness?.shortlistedStudentIds || []);
  const projects = workspace.projects;
  const chartersByProject = new Map(workspace.charters.map((c) => [c.projectId, c]));
  const deliverablesByProject = new Map<string, typeof workspace.deliverables>();
  for (const d of workspace.deliverables) {
    const arr = deliverablesByProject.get(d.projectId) || [];
    arr.push(d);
    deliverablesByProject.set(d.projectId, arr);
  }
  const feedbacksByProject = new Map(workspace.feedbacks.map((f) => [f.projectId, f]));

  const pendingCharters = projects.filter((p) => {
    const c = chartersByProject.get(p.id);
    return c && !c.approvedByBusiness;
  }).length;

  const pendingDeliverables = workspace.deliverables.filter(
    (d) => d.status === 'Pending Review'
  ).length;

  const filteredTalent = filterStudents(workspace.students, {
    searchQuery,
    skill: skillFilter,
    proficiency: profFilter,
    availability: availFilter,
  }).filter((s) => (!onlyShortlisted ? true : shortlistedSet.has(s.id)));

  const skillDemandData = getSkillDemandStats(projects, workspace.students);
  const categoryDist = getCategoryDistribution(projects);

  async function handleToggleShortlist(studentId: string) {
    await api.toggleShortlistStudent(studentId);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243A] dark:text-white">
            {myBusiness ? myBusiness.businessName : 'Corporate Recruiter & Partner Portal'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Post project briefs, approve charters, review deliverables, and shortlist high-readiness student talent.
          </p>
        </div>
        {!showNewForm && (
          <button
            type="button"
            onClick={() => {
              setTab('projects');
              setShowNewForm(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Post a Problem</span>
          </button>
        )}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active &amp; Submitted Briefs</p>
          <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
            {projects.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Charters Awaiting Approval</p>
          <p className="text-2xl font-bold font-mono text-[#2563EB] dark:text-blue-400 mt-1 tabular-nums">
            {pendingCharters}
          </p>
        </div>
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Deliverables to Review</p>
          <p className="text-2xl font-bold font-mono text-[#0F9D92] mt-1 tabular-nums">
            {pendingDeliverables}
          </p>
        </div>
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Shortlisted Candidates</p>
          <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
            {shortlistedSet.size}
          </p>
        </div>
      </div>

      {/* Portal Sub-Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg w-fit" role="tablist">
        {[
          { id: 'projects', label: `Project Briefs & Pipeline (${projects.length})`, Icon: Briefcase },
          { id: 'talent', label: `Talent Discovery (${workspace.students.length})`, Icon: Users },
          { id: 'analytics', label: 'Skill Demand & Insights', Icon: FileCheck2 },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id as BusinessTab)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white dark:bg-[#10243A] text-[#10243A] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PROJECTS & PROBLEM SUBMISSION */}
      {tab === 'projects' && (
        <div className="space-y-6">
          {showNewForm && (
            <BusinessProblemForm
              defaultBusiness={myBusiness}
              userEmail={user.email}
              userName={user.name}
              onCancel={() => setShowNewForm(false)}
              onSuccess={async () => {
                await onRefresh();
                setShowNewForm(false);
              }}
            />
          )}

          <section aria-labelledby="biz-projects-heading" className="space-y-4">
            <h2 id="biz-projects-heading" className="text-lg font-bold text-[#10243A] dark:text-white">
              Your Projects &amp; Recruitment Briefs
            </h2>

            {projects.length === 0 ? (
              <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
                <p className="text-base font-semibold text-slate-900 dark:text-white">No business problems posted yet</p>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">
                  Submit your first short-term project (market research, Excel dashboard, or sales study) to get matched with a DGU student team.
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewForm(true)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Post Your First Problem</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {projects.map((p) => {
                  const charter = chartersByProject.get(p.id);
                  const delivs = deliverablesByProject.get(p.id) || [];
                  const fb = feedbacksByProject.get(p.id);
                  const hasPendingDeliverable = delivs.some((d) => d.status === 'Pending Review');

                  return (
                    <div
                      key={p.id}
                      className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                            <span>{p.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{p.location}</span>
                            <span aria-hidden="true">·</span>
                            <span>{p.timeline}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatINR(p.budgetMin)} – {formatINR(p.budgetMax)}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
                          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{p.description}</p>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>

                      <ProjectStepper status={p.status} />

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {p.assignedStudentIds.length > 0 ? (
                            <span>
                              Matched team: {p.assignedStudentIds.length} DGU student
                              {p.assignedStudentIds.length > 1 ? 's' : ''}
                            </span>
                          ) : (
                            <span>Awaiting coordinator matching</span>
                          )}
                          {hasPendingDeliverable && (
                            <span className="ml-2 font-semibold text-[#0F9D92]">
                              · Deliverable awaiting your review
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {charter && (
                            <button
                              type="button"
                              onClick={() => onNavigate(`/projects/${p.id}/charter`)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                                !charter.approvedByBusiness
                                  ? 'bg-[#0F9D92] text-white border-[#0F9D92] hover:bg-teal-700'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{charter.approvedByBusiness ? 'View Charter' : 'Review & Approve Charter'}</span>
                            </button>
                          )}
                          {['Delivered', 'Feedback Collected', 'Paid', 'Closed'].includes(p.status) && !fb && (
                            <button
                              type="button"
                              onClick={() => onNavigate(`/projects/${p.id}/feedback`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 whitespace-nowrap"
                            >
                              <MessageSquareHeart className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Give Feedback</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onNavigate(`/projects/${p.id}`)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#10243A] dark:bg-[#2563EB] text-white hover:bg-[#173f73] whitespace-nowrap"
                          >
                            <span>Open Project</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: TALENT DISCOVERY & SHORTLISTING */}
      {tab === 'talent' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
              <input
                aria-label="Search talent candidates"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by skill, batch, or past projects..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              />
            </div>
            <select
              aria-label="Filter candidates by skill"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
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
              aria-label="Filter candidates by proficiency"
              value={profFilter}
              onChange={(e) => setProfFilter(e.target.value as SkillProficiency | 'All')}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
            >
              <option value="All">Any Proficiency</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter candidates by availability"
                value={availFilter}
                onChange={(e) => setAvailFilter(e.target.value as AvailabilityStatus | 'All')}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
              >
                <option value="All">All Status</option>
                <option value="Available">Available</option>
                <option value="Busy">Busy</option>
              </select>
              <button
                type="button"
                onClick={() => setOnlyShortlisted(!onlyShortlisted)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                  onlyShortlisted
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                }`}
              >
                Shortlist ({shortlistedSet.size})
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Privacy safeguard: Candidate direct contact emails and phone numbers remain masked until matched onto your active project charter.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTalent.map((stu) => {
              const readiness = calculateStudentSkillScore(stu);
              const isShortlisted = shortlistedSet.has(stu.id);
              return (
                <div
                  key={stu.id}
                  className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#10243A] dark:text-white">{stu.name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {stu.programBatch} · {stu.weeklyHours} hrs/wk
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#0F9D92] tabular-nums">
                        Readiness {readiness.score}/100
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      {stu.skills.map((s) => `${s.name} (${s.proficiency})`).join(' · ')}
                    </p>
                    {stu.pastProjects && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">{stu.pastProjects}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        stu.availabilityStatus === 'Available' ? 'text-[#0F9D92]' : 'text-amber-600'
                      }`}
                    >
                      {stu.availabilityStatus}
                      {stu.email ? ` · ${stu.email}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleShortlist(stu.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        isShortlisted
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SKILL DEMAND & PIPELINE ANALYTICS */}
      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-base font-bold text-[#10243A] dark:text-white">
              Campus Skill Supply vs Project Demand
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare available student capabilities against active project skill needs
            </p>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillDemandData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="skill" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="studentSupply" name="Student Supply" fill="#0F9D92" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="projectDemand" name="Project Demand" fill="#2563EB" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-base font-bold text-[#10243A] dark:text-white">
              Project Brief Category Mix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Distribution of submitted engagement types
            </p>
            <div className="h-64 mt-4">
              {categoryDist.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  Submit a project brief to view category analytics.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryDist}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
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
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
