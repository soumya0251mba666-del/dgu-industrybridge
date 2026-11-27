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
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AvailabilityStatus,
  SkillProficiency,
  StudentSkill,
  User,
  WorkspaceSnapshot,
} from '../types/models';
import {
  calculateStudentProfileCompletion,
  calculateStudentSkillScore,
  formatINR,
  getRecommendedProjectsForStudent,
  STANDARD_SKILLS,
} from '../utils/domain';
import { ProjectStepper, StatusBadge } from './StatusBadge';

interface StudentDashboardProps {
  user: User;
  workspace: WorkspaceSnapshot;
  onRefresh: () => Promise<void>;
  onNavigate: (path: string) => void;
}

const PROF_NUMERIC: Record<SkillProficiency, number> = {
  Beginner: 35,
  Intermediate: 70,
  Advanced: 100,
};

export function StudentDashboard({
  user,
  workspace,
  onRefresh,
  onNavigate,
}: StudentDashboardProps) {
  const myProfile = workspace.students.find((s) => s.userId === user.id);

  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(myProfile?.name || user.name);
  const [enrollmentNumber, setEnrollmentNumber] = useState(myProfile?.enrollmentNumber || '');
  const [programBatch, setProgramBatch] = useState(myProfile?.programBatch || 'MBA · Batch 2025–27');
  const [phone, setPhone] = useState(myProfile?.phone || '');
  const [skills, setSkills] = useState<StudentSkill[]>(myProfile?.skills || []);
  const [newSkillName, setNewSkillName] = useState<string>(STANDARD_SKILLS[0]);
  const [newSkillProf, setNewSkillProf] = useState<SkillProficiency>('Intermediate');
  const [pastProjects, setPastProjects] = useState(myProfile?.pastProjects || '');
  const [portfolioUrl, setPortfolioUrl] = useState(myProfile?.portfolioUrl || '');
  const [weeklyHours, setWeeklyHours] = useState(myProfile?.weeklyHours || 12);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(
    myProfile?.availabilityStatus || 'Available'
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [error, setError] = useState('');
  const [rsvpIds, setRsvpIds] = useState<Record<string, boolean>>({});

  const assignedProjects = myProfile
    ? workspace.projects.filter((p) => p.assignedStudentIds.includes(myProfile.id))
    : [];
  const openOpportunityPool = myProfile
    ? workspace.projects.filter((p) => !p.assignedStudentIds.includes(myProfile.id))
    : workspace.projects;

  const recommendedOpportunities = getRecommendedProjectsForStudent(myProfile, openOpportunityPool);
  const chartersByProject = new Map(workspace.charters.map((c) => [c.projectId, c]));

  const pendingInvitations = myProfile
    ? assignedProjects.filter((p) => p.studentResponses[myProfile.id] === 'Pending')
    : [];

  const profileCompletion = calculateStudentProfileCompletion(myProfile);
  const skillScore = calculateStudentSkillScore(myProfile);
  const skillChartData = (myProfile?.skills || []).map((s) => ({
    skill: s.name,
    level: PROF_NUMERIC[s.proficiency] ?? 50,
    proficiency: s.proficiency,
  }));

  function addSkill() {
    if (!newSkillName.trim()) return;
    if (skills.some((s) => s.name.toLowerCase() === newSkillName.trim().toLowerCase())) {
      setSkills((prev) =>
        prev.map((s) =>
          s.name.toLowerCase() === newSkillName.trim().toLowerCase()
            ? { ...s, proficiency: newSkillProf }
            : s
        )
      );
      return;
    }
    setSkills((prev) => [...prev, { name: newSkillName.trim(), proficiency: newSkillProf }]);
  }

  function removeSkill(skillName: string) {
    setSkills((prev) => prev.filter((s) => s.name !== skillName));
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaveMessage('');
    setSaving(true);
    try {
      await api.updateMyStudentProfile({
        name,
        enrollmentNumber,
        programBatch,
        phone,
        skills,
        pastProjects,
        portfolioUrl,
        weeklyHours: Number(weeklyHours),
        availabilityStatus,
      });
      await onRefresh();
      setEditingProfile(false);
      setSaveMessage('Profile updated and synced with IndustryBridge coordinators & recruiters.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRespond(projectId: string, response: 'Accepted' | 'Declined') {
    await api.respondAssignment(projectId, response);
    await onRefresh();
  }

  async function handleWorkshopRsvp(id: string) {
    await api.registerForWorkshop(id);
    setRsvpIds((prev) => ({ ...prev, [id]: true }));
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#10243A] dark:bg-[#2563EB] text-white flex items-center justify-center text-sm font-bold shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#10243A] dark:text-white">
              Welcome back, {user.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              Track your career readiness, respond to matched team briefs, and explore industry workshops.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditingProfile(!editingProfile)}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#10243A] dark:bg-[#2563EB] rounded-lg hover:bg-[#173f73] dark:hover:bg-blue-600 whitespace-nowrap shrink-0"
        >
          {editingProfile ? 'Cancel Edit' : 'Edit Skill Profile'}
        </button>
      </div>

      {/* Career Readiness KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Profile Completion</p>
          <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
            {profileCompletion.pct}%
          </p>
          <div className="mt-2 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F9D92] rounded-full"
              style={{ width: `${profileCompletion.pct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Skill Readiness Score</p>
          <p className="text-2xl font-bold font-mono text-[#2563EB] dark:text-blue-400 mt-1 tabular-nums">
            {skillScore.score}/100
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{skillScore.tier}</p>
        </div>

        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned Projects</p>
          <p className="text-2xl font-bold font-mono text-[#10243A] dark:text-white mt-1 tabular-nums">
            {assignedProjects.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {pendingInvitations.length} awaiting response
          </p>
        </div>

        <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Recommendations</p>
          <p className="text-2xl font-bold font-mono text-[#0F9D92] mt-1 tabular-nums">
            {recommendedOpportunities.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {workspace.workshops.length} campus sessions
          </p>
        </div>
      </div>

      {saveMessage && (
        <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs font-medium text-teal-800 dark:text-teal-200">
          {saveMessage}
        </div>
      )}

      {/* Pending Invitations Alert */}
      {pendingInvitations.length > 0 && myProfile && (
        <section className="bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#10243A] dark:text-white">
            Project Invitations Awaiting Response ({pendingInvitations.length})
          </h2>
          <div className="space-y-3">
            {pendingInvitations.map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-[#10243A] border border-blue-200 dark:border-slate-700 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {p.businessName} · {p.location} · {p.timeline}
                    {p.teamLeadId === myProfile.id ? ' · Nominated as Team Lead' : ''}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{p.title}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRespond(p.id, 'Accepted')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F9D92] rounded-lg hover:bg-teal-700"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespond(p.id, 'Declined')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skill Profile Card / Editor + Skill Readiness Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Update Student Skill Profile</h2>
              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sp-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    id="sp-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="sp-enr" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Enrollment Number
                  </label>
                  <input
                    id="sp-enr"
                    required
                    value={enrollmentNumber}
                    onChange={(e) => setEnrollmentNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="sp-batch" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Program &amp; Batch
                  </label>
                  <input
                    id="sp-batch"
                    required
                    value={programBatch}
                    onChange={(e) => setProgramBatch(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="sp-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="sp-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="sp-hours" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Weekly Availability (Hours)
                  </label>
                  <input
                    id="sp-hours"
                    type="number"
                    min={1}
                    max={40}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="sp-avail" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Availability Status
                  </label>
                  <select
                    id="sp-avail"
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Skills &amp; Proficiency
                </span>
                <div className="flex flex-wrap gap-2 mb-3">
                  {skills.map((sk) => (
                    <div
                      key={sk.name}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">{sk.name}</span>
                      <span className="text-slate-500">· {sk.proficiency}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(sk.name)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label={`Remove ${sk.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Choose skill"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  >
                    {STANDARD_SKILLS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Choose skill proficiency"
                    value={newSkillProf}
                    onChange={(e) => setNewSkillProf(e.target.value as SkillProficiency)}
                    className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                  <button
                    type="button"
                    onClick={addSkill}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#10243A] dark:text-white bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Skill</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sp-past" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Past Projects / Internships
                  </label>
                  <textarea
                    id="sp-past"
                    rows={2}
                    value={pastProjects}
                    onChange={(e) => setPastProjects(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="sp-link" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Portfolio / LinkedIn Link
                  </label>
                  <input
                    id="sp-link"
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg"
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          ) : myProfile ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#10243A] dark:text-white">{myProfile.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {myProfile.enrollmentNumber} · {myProfile.programBatch} · {myProfile.email}
                  </p>
                </div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  Status:{' '}
                  <span
                    className={
                      myProfile.availabilityStatus === 'Available'
                        ? 'text-[#0F9D92]'
                        : 'text-amber-600'
                    }
                  >
                    {myProfile.availabilityStatus}
                  </span>{' '}
                  · {myProfile.weeklyHours} hrs/week
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                {myProfile.skills.map((s) => (
                  <span key={s.name}>
                    <strong className="font-semibold text-[#10243A] dark:text-white">{s.name}</strong> ({s.proficiency})
                  </span>
                ))}
              </div>

              {myProfile.pastProjects && (
                <p className="text-sm text-slate-600 dark:text-slate-300">{myProfile.pastProjects}</p>
              )}

              {profileCompletion.missingFields.length > 0 && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Next to reach 100%:</span>{' '}
                  {profileCompletion.missingFields.join(', ')}
                </div>
              )}
            </div>
          ) : null}
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#10243A] dark:text-white">
                Skill Proficiency Profile
              </h2>
              <Award className="w-4 h-4 text-[#0F9D92]" aria-hidden="true" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Recruiters discover candidates based on verified project skills
            </p>
          </div>
          <div className="h-52 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  skillChartData.length > 0
                    ? skillChartData
                    : [{ skill: 'Add Skills', level: 20, proficiency: 'Beginner' as SkillProficiency }]
                }
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="skill"
                  width={110}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip />
                <Bar
                  dataKey="level"
                  name="Readiness"
                  fill="#2563EB"
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Assigned Projects (Core MVP workflow preserved) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#10243A] dark:text-white">
            Assigned Projects ({assignedProjects.length})
          </h2>
        </div>

        {assignedProjects.length === 0 ? (
          <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">No projects assigned yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Keep your skill tags and availability up to date. You will receive an in-app notification when matched by the coordinator.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {assignedProjects.map((p) => {
              const charter = chartersByProject.get(p.id);
              const myResp = myProfile ? p.studentResponses[myProfile.id] : undefined;
              const isLead = myProfile?.id === p.teamLeadId;

              return (
                <div
                  key={p.id}
                  className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span>{p.businessName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{isLead ? 'Team Lead' : 'Team Member'}</span>
                        {myResp && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Invite: {myResp}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>

                  <ProjectStepper status={p.status} />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      {charter ? (
                        <span className="font-mono tabular-nums">
                          Team Payout: {formatINR(charter.studentPayoutInr)} (Charter{' '}
                          {charter.approvedByBusiness ? 'Approved' : 'Pending Business Approval'})
                        </span>
                      ) : (
                        <span>Charter pending coordinator setup</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/projects/${p.id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#10243A] dark:bg-[#2563EB] text-white hover:bg-[#173f73]"
                    >
                      <span>Open Workspace &amp; Deliverables</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended Opportunities & Learning Workshops */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#0F9D92]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#10243A] dark:text-white">
              Recommended Industry Projects
            </h2>
          </div>
          <div className="space-y-3">
            {recommendedOpportunities.length === 0 ? (
              <div className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500">
                No additional open briefs right now.
              </div>
            ) : (
              recommendedOpportunities.map(({ project: p, matchPct, matchedSkills }) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.businessName} · {p.location} · {p.timeline}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{p.title}</h3>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#0F9D92] shrink-0 tabular-nums">
                      {matchPct}% skill match
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{p.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Skills: {p.requiredSkills.join(', ')}
                      {matchedSkills.length > 0 ? ` (${matchedSkills.length} matched)` : ''}
                    </span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatINR(p.budgetMin)}–{formatINR(p.budgetMax)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#10243A] dark:text-white">
              Learning Workshops &amp; Mentorship Clinics
            </h2>
          </div>
          <div className="space-y-3">
            {workspace.workshops.map((w) => (
              <div
                key={w.id}
                className="bg-white dark:bg-[#10243A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#2563EB] dark:text-blue-400 font-semibold">
                      {w.type} · {w.department}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{w.title}</h3>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {w.date}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{w.description}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {w.registeredCount}/{w.capacity} seats · {w.facultyName}
                  </span>
                  <button
                    type="button"
                    disabled={Boolean(rsvpIds[w.id])}
                    onClick={() => handleWorkshopRsvp(w.id)}
                    className="px-3 py-1.5 rounded-lg font-semibold bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 hover:bg-blue-100 disabled:opacity-60"
                  >
                    {rsvpIds[w.id] ? 'Registered' : 'Reserve Seat'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
