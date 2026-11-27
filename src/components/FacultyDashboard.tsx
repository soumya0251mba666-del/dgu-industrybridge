import { useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, Briefcase, Plus, Users } from 'lucide-react';
import { api } from '../lib/api';
import type {
  CollaborationStatus,
  CollaborationType,
  User,
  WorkspaceSnapshot,
} from '../types/models';
import { formatINR, getSkillDemandStats } from '../utils/domain';
import { StatusBadge } from './StatusBadge';

interface FacultyDashboardProps {
  user: User;
  workspace: WorkspaceSnapshot;
  onRefresh: () => Promise<void>;
}

type FacultyTab = 'collaborations' | 'projects' | 'talent';

export function FacultyDashboard({
  user,
  workspace,
  onRefresh,
}: FacultyDashboardProps) {
  const [tab, setTab] = useState<FacultyTab>('collaborations');
  const [showNewSession, setShowNewSession] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CollaborationType>('Workshop');
  const [department, setDepartment] = useState('School of Management & Analytics');
  const [partnerOrganization, setPartnerOrganization] = useState('');
  const [date, setDate] = useState('2026-12-22');
  const [capacity, setCapacity] = useState(40);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const skillStats = getSkillDemandStats(workspace.projects, workspace.students);

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createWorkshop({
        title,
        type,
        department,
        partnerOrganization,
        date,
        capacity: Number(capacity),
        description,
        status: 'Open',
      });
      setTitle('');
      setPartnerOrganization('');
      setDescription('');
      setShowNewSession(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStatus(id: string, status: CollaborationStatus) {
    await api.updateWorkshopStatus(id, status);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10243A] dark:text-white">
            Faculty Collaboration &amp; Mentorship Portal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Signed in as {user.name}. Manage industry workshops, guest lectures, research partnerships, and student mentorship.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('collaborations');
            setShowNewSession(!showNewSession);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Schedule Workshop / Research</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Workshops &amp; Research</p>
          <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
            {workspace.workshops.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Live Industry Projects</p>
          <p className="text-2xl font-bold font-mono text-[#2563EB] dark:text-blue-400 mt-1 tabular-nums">
            {workspace.projects.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Student Talent Pool</p>
          <p className="text-2xl font-bold font-mono text-[#0F9D92] mt-1 tabular-nums">
            {workspace.students.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Industry Partners</p>
          <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
            {workspace.businesses.length}
          </p>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg w-fit" role="tablist">
        {[
          { id: 'collaborations', label: `Workshops & Collaborations (${workspace.workshops.length})`, Icon: BookOpen },
          { id: 'projects', label: `Industry Projects (${workspace.projects.length})`, Icon: Briefcase },
          { id: 'talent', label: `Student Readiness (${workspace.students.length})`, Icon: Users },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id as FacultyTab)}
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

      {tab === 'collaborations' && (
        <div className="space-y-4">
          {showNewSession && (
            <form
              onSubmit={handleCreateSession}
              className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1" htmlFor="fac-title">
                  Session / Collaboration Title
                </label>
                <input
                  id="fac-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Financial Modeling Clinic with Selaqui SMEs"
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="fac-type">
                  Collaboration Type
                </label>
                <select
                  id="fac-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as CollaborationType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                >
                  <option value="Workshop">Workshop</option>
                  <option value="Guest Lecture">Guest Lecture</option>
                  <option value="Research Collaboration">Research Collaboration</option>
                  <option value="Mentorship">Mentorship</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="fac-dept">
                  Department
                </label>
                <input
                  id="fac-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="fac-partner">
                  Industry Partner (Optional)
                </label>
                <input
                  id="fac-partner"
                  value={partnerOrganization}
                  onChange={(e) => setPartnerOrganization(e.target.value)}
                  placeholder="e.g. Doon Precision Packaging"
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="fac-date">
                    Date
                  </label>
                  <input
                    id="fac-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" htmlFor="fac-cap">
                    Capacity
                  </label>
                  <input
                    id="fac-cap"
                    type="number"
                    min={5}
                    max={500}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold mb-1" htmlFor="fac-desc">
                  Objectives &amp; Outcomes
                </label>
                <textarea
                  id="fac-desc"
                  required
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe topics, student prerequisites, and expected academic-industry outcomes."
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewSession(false)}
                  className="px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg"
                >
                  {saving ? 'Publishing...' : 'Publish Session'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspace.workshops.map((w) => (
              <div
                key={w.id}
                className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                      {w.type} · {w.department}
                      {w.isSampleData ? ' · Sample Baseline' : ''}
                    </span>
                    <select
                      aria-label={`Status for ${w.title}`}
                      value={w.status}
                      onChange={(e) => handleUpdateStatus(w.id, e.target.value as CollaborationStatus)}
                      className="px-2 py-1 text-xs border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded"
                    >
                      <option value="Open">Open</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{w.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{w.description}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <span>{w.partnerOrganization || 'DGU Academic Track'}</span>
                  <span>
                    {w.date} · {w.registeredCount}/{w.capacity} enrolled
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'projects' && (
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {workspace.projects.map((p) => (
            <div key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {p.businessName} · {p.category} · {p.timeline} ·{' '}
                  <span className="font-mono tabular-nums">
                    {formatINR(p.budgetMin)}–{formatINR(p.budgetMax)}
                  </span>
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{p.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Required skills: {p.requiredSkills.join(', ')} · Assigned team: {p.assignedStudentIds.length} student(s)
                </p>
              </div>
              <StatusBadge status={p.status} />
            </div>
          ))}
        </div>
      )}

      {tab === 'talent' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-base font-bold text-[#10243A] dark:text-white">
              Cohort Skill Supply vs Industry Project Demand
            </h2>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillStats} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspace.students.map((s) => (
              <div
                key={s.id}
                className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {s.enrollmentNumber} · {s.programBatch}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#0F9D92]">{s.availabilityStatus}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  {s.skills.map((sk) => `${sk.name} (${sk.proficiency})`).join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
