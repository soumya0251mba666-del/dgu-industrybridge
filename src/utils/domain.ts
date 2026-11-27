import type {
  AvailabilityStatus,
  CustomerInterview,
  FinancialAssumptions,
  Lead,
  LeadSource,
  Project,
  ProjectCharter,
  ProjectFeedback,
  ProjectStatus,
  SkillProficiency,
  StudentProfile,
} from '../types/models.js';

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Submitted',
  'Under Review',
  'Matched',
  'Charter Approved',
  'In Progress',
  'Delivered',
  'Feedback Collected',
  'Paid',
  'Closed',
];

export const PROJECT_CATEGORIES = [
  'Market Research',
  'Customer Analysis',
  'Competitor Analysis',
  'Sales Analysis',
  'Financial Analysis',
  'Digital Marketing',
  'Excel/Power BI Dashboard',
  'Operations/Process Analysis',
  'Other',
] as const;

export const STANDARD_SKILLS = [
  'Finance',
  'Marketing',
  'Analytics',
  'Excel',
  'Power BI',
  'Market Research',
  'Customer Analysis',
  'Competitor Analysis',
  'Sales Analysis',
  'Financial Analysis',
  'Digital Marketing',
  'Operations',
  'Process Analysis',
  'HR',
] as const;

export const LEAD_SOURCES: LeadSource[] = [
  'Direct outreach',
  'Faculty-alumni referral',
  'LinkedIn',
  'Local network-WhatsApp',
];

export const DEFAULT_FINANCIAL_ASSUMPTIONS: FinancialAssumptions = {
  avgProjectValue: 5000,
  commissionPct: 20,
  variableCostPerProject: 250,
  monthlyFixedCost: 15000,
  projectedMonthlyProjects: 10,
};

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Allows any valid email (including @gmail.com and @dgu.ac.in) for student onboarding
export function validateStudentEmail(email: string): boolean {
  return validateEmailFormat(email);
}

export function getStatusIndex(status: ProjectStatus): number {
  return PROJECT_STATUSES.indexOf(status);
}

export function getNextStatus(status: ProjectStatus): ProjectStatus | null {
  const idx = getStatusIndex(status);
  if (idx === -1 || idx >= PROJECT_STATUSES.length - 1) return null;
  return PROJECT_STATUSES[idx + 1];
}

export interface RankedStudent {
  student: StudentProfile;
  overlapCount: number;
  matchedSkills: string[];
  proficiencyWeight: number;
}

const PROFICIENCY_SCORE: Record<SkillProficiency, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export function rankStudentsBySkillOverlap(
  requiredSkills: string[],
  students: StudentProfile[]
): RankedStudent[] {
  const normalizedRequired = requiredSkills.map((s) => s.trim().toLowerCase()).filter(Boolean);

  return students
    .map((student) => {
      const matchedSkills: string[] = [];
      let proficiencyWeight = 0;

      for (const req of normalizedRequired) {
        const found = student.skills.find(
          (sk) =>
            sk.name.trim().toLowerCase() === req ||
            sk.name.trim().toLowerCase().includes(req) ||
            req.includes(sk.name.trim().toLowerCase())
        );
        if (found) {
          matchedSkills.push(found.name);
          proficiencyWeight += PROFICIENCY_SCORE[found.proficiency] ?? 1;
        }
      }

      return {
        student,
        overlapCount: matchedSkills.length,
        matchedSkills,
        proficiencyWeight,
      };
    })
    .sort((a, b) => {
      if (b.overlapCount !== a.overlapCount) return b.overlapCount - a.overlapCount;
      if (a.student.availabilityStatus !== b.student.availabilityStatus) {
        return a.student.availabilityStatus === 'Available' ? -1 : 1;
      }
      if (b.proficiencyWeight !== a.proficiencyWeight) {
        return b.proficiencyWeight - a.proficiencyWeight;
      }
      return b.student.weeklyHours - a.student.weeklyHours;
    });
}

export interface StudentFilterCriteria {
  searchQuery?: string;
  skill?: string;
  proficiency?: SkillProficiency | 'All';
  availability?: AvailabilityStatus | 'All';
}

export function filterStudents(
  students: StudentProfile[],
  criteria: StudentFilterCriteria
): StudentProfile[] {
  const q = (criteria.searchQuery || '').trim().toLowerCase();
  const skillFilter = (criteria.skill || 'All').trim().toLowerCase();
  const profFilter = criteria.proficiency || 'All';
  const availFilter = criteria.availability || 'All';

  return students.filter((student) => {
    if (availFilter !== 'All' && student.availabilityStatus !== availFilter) {
      return false;
    }
    if (q) {
      const hay = [
        student.name,
        student.enrollmentNumber,
        student.programBatch,
        student.pastProjects,
        ...student.skills.map((s) => s.name),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (skillFilter !== 'all' && skillFilter !== '') {
      const matchingSkill = student.skills.find(
        (s) => s.name.trim().toLowerCase() === skillFilter
      );
      if (!matchingSkill) return false;
      if (profFilter !== 'All' && matchingSkill.proficiency !== profFilter) {
        return false;
      }
    } else if (profFilter !== 'All') {
      const hasProf = student.skills.some((s) => s.proficiency === profFilter);
      if (!hasProf) return false;
    }
    return true;
  });
}

export function calculateStudentProfileCompletion(student: StudentProfile | undefined): {
  pct: number;
  missingFields: string[];
} {
  if (!student) {
    return { pct: 0, missingFields: ['Complete student onboarding'] };
  }
  const checks: { label: string; ok: boolean }[] = [
    { label: 'Full name', ok: Boolean(student.name.trim()) },
    { label: 'Enrollment number', ok: Boolean(student.enrollmentNumber.trim()) && student.enrollmentNumber !== 'DGU-NEW' },
    { label: 'Program & batch', ok: Boolean(student.programBatch.trim()) },
    { label: 'Phone / WhatsApp', ok: Boolean(student.phone.trim()) },
    { label: 'At least 3 skills', ok: student.skills.length >= 3 },
    { label: 'Past projects summary', ok: student.pastProjects.trim().length >= 15 },
    { label: 'Portfolio or LinkedIn URL', ok: Boolean(student.portfolioUrl.trim()) },
    { label: 'Weekly availability hours', ok: student.weeklyHours > 0 },
  ];
  const passed = checks.filter((c) => c.ok).length;
  return {
    pct: Math.round((passed / checks.length) * 100),
    missingFields: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function calculateStudentSkillScore(student: StudentProfile | undefined): {
  score: number;
  tier: string;
  advancedCount: number;
  intermediateCount: number;
} {
  if (!student || student.skills.length === 0) {
    return { score: 0, tier: 'Getting Started', advancedCount: 0, intermediateCount: 0 };
  }
  const advancedCount = student.skills.filter((s) => s.proficiency === 'Advanced').length;
  const intermediateCount = student.skills.filter((s) => s.proficiency === 'Intermediate').length;
  const skillPoints = student.skills.reduce(
    (sum, s) => sum + (PROFICIENCY_SCORE[s.proficiency] ?? 1) * 10,
    0
  );
  const experienceBonus = student.pastProjects.trim().length > 20 ? 12 : 0;
  const portfolioBonus = student.portfolioUrl.trim() ? 8 : 0;
  const availabilityBonus = student.availabilityStatus === 'Available' ? 5 : 0;
  const rawScore = Math.min(100, Math.round(skillPoints * 0.75 + experienceBonus + portfolioBonus + availabilityBonus));
  const tier =
    rawScore >= 85
      ? 'Industry Ready'
      : rawScore >= 65
      ? 'Project Verified'
      : rawScore >= 40
      ? 'Developing Talent'
      : 'Getting Started';
  return { score: rawScore, tier, advancedCount, intermediateCount };
}

export interface RecommendedOpportunity {
  project: Project;
  matchPct: number;
  matchedSkills: string[];
}

export function getRecommendedProjectsForStudent(
  student: StudentProfile | undefined,
  projects: Project[]
): RecommendedOpportunity[] {
  const openProjects = projects.filter((p) =>
    ['Submitted', 'Under Review', 'Matched', 'In Progress'].includes(p.status)
  );
  if (!student) {
    return openProjects.map((project) => ({ project, matchPct: 50, matchedSkills: [] }));
  }

  const stuSkills = student.skills.map((s) => s.name.trim().toLowerCase());
  return openProjects
    .map((project) => {
      const matchedSkills: string[] = [];
      for (const req of project.requiredSkills) {
        const norm = req.trim().toLowerCase();
        if (stuSkills.some((s) => s === norm || s.includes(norm) || norm.includes(s))) {
          matchedSkills.push(req);
        }
      }
      const denom = Math.max(1, project.requiredSkills.length);
      const matchPct = Math.min(100, Math.round((matchedSkills.length / denom) * 100));
      return { project, matchPct, matchedSkills };
    })
    .sort((a, b) => b.matchPct - a.matchPct);
}

export function getCategoryDistribution(projects: Project[]): { name: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const p of projects) {
    counts.set(p.category, (counts.get(p.category) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function getSkillDemandStats(
  projects: Project[],
  students: StudentProfile[]
): { skill: string; projectDemand: number; studentSupply: number }[] {
  const demandMap = new Map<string, number>();
  const supplyMap = new Map<string, number>();

  for (const p of projects) {
    for (const sk of p.requiredSkills) {
      demandMap.set(sk, (demandMap.get(sk) || 0) + 1);
    }
  }
  for (const st of students) {
    for (const sk of st.skills) {
      supplyMap.set(sk.name, (supplyMap.get(sk.name) || 0) + 1);
    }
  }

  const allSkills = new Set([...demandMap.keys(), ...supplyMap.keys()]);
  return Array.from(allSkills)
    .map((skill) => ({
      skill,
      projectDemand: demandMap.get(skill) || 0,
      studentSupply: supplyMap.get(skill) || 0,
    }))
    .sort((a, b) => b.projectDemand + b.studentSupply - (a.projectDemand + a.studentSupply))
    .slice(0, 7);
}

export function getWeeklyProjectTrends(projects: Project[]): { week: string; projects: number; activeOrPaid: number }[] {
  const buckets = [
    { week: 'Wk 1 (Oct 25)', projects: 0, activeOrPaid: 0 },
    { week: 'Wk 2 (Nov 01)', projects: 0, activeOrPaid: 0 },
    { week: 'Wk 3 (Nov 08)', projects: 0, activeOrPaid: 0 },
    { week: 'Wk 4 (Nov 15+)', projects: 0, activeOrPaid: 0 },
  ];

  for (const p of projects) {
    const dt = new Date(p.createdAt).getTime();
    const isActiveOrPaid = ['In Progress', 'Delivered', 'Feedback Collected', 'Paid', 'Closed'].includes(p.status);
    let idx = 3;
    if (dt < new Date('2026-11-01T00:00:00Z').getTime()) idx = 0;
    else if (dt < new Date('2026-11-08T00:00:00Z').getTime()) idx = 1;
    else if (dt < new Date('2026-11-15T00:00:00Z').getTime()) idx = 2;
    buckets[idx].projects += 1;
    if (isActiveOrPaid) buckets[idx].activeOrPaid += 1;
  }
  return buckets;
}

export function calculateCharterFinancials(totalFeeInr: number, commissionPct: number) {
  const safeFee = Math.max(0, Number(totalFeeInr) || 0);
  const safePct = Math.min(100, Math.max(0, Number(commissionPct) || 0));
  const commissionAmount = Math.round((safeFee * safePct) / 100);
  const studentPayoutInr = Math.max(0, safeFee - commissionAmount);
  return {
    totalFeeInr: safeFee,
    commissionPct: safePct,
    commissionAmount,
    studentPayoutInr,
  };
}

export interface FinancialSnapshotOutput {
  revenuePerProject: number;
  contributionPerProject: number;
  monthlyRevenue: number;
  monthlyVariableCost: number;
  monthlyOperatingSurplus: number;
  breakEvenProjectsPerMonth: number | null;
}

export function calculateFinancialSnapshot(
  assumptions: FinancialAssumptions
): FinancialSnapshotOutput {
  const avgVal = Math.max(0, Number(assumptions.avgProjectValue) || 0);
  const commPct = Math.min(100, Math.max(0, Number(assumptions.commissionPct) || 0));
  const varCost = Math.max(0, Number(assumptions.variableCostPerProject) || 0);
  const fixedCost = Math.max(0, Number(assumptions.monthlyFixedCost) || 0);
  const projects = Math.max(0, Number(assumptions.projectedMonthlyProjects) || 0);

  const revenuePerProject = Math.round((avgVal * commPct) / 100);
  const contributionPerProject = revenuePerProject - varCost;
  const monthlyRevenue = revenuePerProject * projects;
  const monthlyVariableCost = varCost * projects;
  const monthlyOperatingSurplus = contributionPerProject * projects - fixedCost;
  const breakEvenProjectsPerMonth =
    contributionPerProject > 0 ? Math.ceil(fixedCost / contributionPerProject) : null;

  return {
    revenuePerProject,
    contributionPerProject,
    monthlyRevenue,
    monthlyVariableCost,
    monthlyOperatingSurplus,
    breakEvenProjectsPerMonth,
  };
}

export interface ValidationMetrics {
  businessesRegistered: number;
  totalLeads: number;
  qualifiedLeads: number;
  proposalsSent: number;
  paidPilotsSecured: number;
  pilotsCompleted: number;
  totalProjectValue: number;
  commissionEarned: number;
  studentPayouts: number;
  avgUsefulness: number | null;
  onTimePct: number | null;
  repeatInterestPct: number | null;
  avgNps: number | null;
  funnel: { stage: string; count: number }[];
  leadSourceBreakdown: {
    source: LeadSource;
    leads: number;
    qualified: number;
    conversions: number;
    conversionRatePct: number;
  }[];
}

export function calculateValidationMetrics(params: {
  businessesCount: number;
  projects: Project[];
  charters: ProjectCharter[];
  feedbacks: ProjectFeedback[];
  leads: Lead[];
  interviews?: CustomerInterview[];
}): ValidationMetrics {
  const { businessesCount, projects, charters, feedbacks, leads } = params;

  const qualifiedLeads = leads.filter((l) =>
    ['Qualified', 'Proposal Sent', 'Paid Pilot', 'Completed'].includes(l.stage)
  ).length;
  const proposalsSent = leads.filter((l) =>
    ['Proposal Sent', 'Paid Pilot', 'Completed'].includes(l.stage)
  ).length;

  const charterByProject = new Map(charters.map((c) => [c.projectId, c]));

  let totalProjectValue = 0;
  let commissionEarned = 0;
  let studentPayouts = 0;

  const paidStatuses: ProjectStatus[] = ['Paid', 'Closed'];
  const completedStatuses: ProjectStatus[] = ['Delivered', 'Feedback Collected', 'Paid', 'Closed'];
  const approvedOrLater: ProjectStatus[] = [
    'Charter Approved',
    'In Progress',
    'Delivered',
    'Feedback Collected',
    'Paid',
    'Closed',
  ];
  const matchedOrLater: ProjectStatus[] = ['Matched', ...approvedOrLater];

  let paidPilotsSecured = 0;
  let pilotsCompleted = 0;

  for (const p of projects) {
    const charter = charterByProject.get(p.id);
    if (paidStatuses.includes(p.status)) {
      paidPilotsSecured += 1;
      const fee = p.paidAmount ?? charter?.totalFeeInr ?? 0;
      const pct = charter?.commissionPct ?? 20;
      const fin = calculateCharterFinancials(fee, pct);
      totalProjectValue += fin.totalFeeInr;
      commissionEarned += fin.commissionAmount;
      studentPayouts += fin.studentPayoutInr;
    }
    if (completedStatuses.includes(p.status)) {
      pilotsCompleted += 1;
    }
  }

  const avgUsefulness =
    feedbacks.length > 0
      ? Number(
          (feedbacks.reduce((sum, f) => sum + f.usefulness, 0) / feedbacks.length).toFixed(1)
        )
      : null;

  const onTimePct =
    feedbacks.length > 0
      ? Math.round((feedbacks.filter((f) => f.onTime).length / feedbacks.length) * 100)
      : null;

  const repeatInterestPct =
    feedbacks.length > 0
      ? Math.round((feedbacks.filter((f) => f.wouldPayAgain).length / feedbacks.length) * 100)
      : null;

  const avgNps =
    feedbacks.length > 0
      ? Number((feedbacks.reduce((sum, f) => sum + f.nps, 0) / feedbacks.length).toFixed(1))
      : null;

  const funnel = [
    { stage: 'Submitted', count: projects.length },
    {
      stage: 'Matched',
      count: projects.filter((p) => matchedOrLater.includes(p.status)).length,
    },
    {
      stage: 'Charter Approved',
      count: projects.filter((p) => approvedOrLater.includes(p.status)).length,
    },
    {
      stage: 'Delivered',
      count: projects.filter((p) => completedStatuses.includes(p.status)).length,
    },
    {
      stage: 'Paid',
      count: projects.filter((p) => paidStatuses.includes(p.status)).length,
    },
  ];

  const leadSourceBreakdown = LEAD_SOURCES.map((source) => {
    const sourceLeads = leads.filter((l) => l.source === source);
    const qualified = sourceLeads.filter((l) =>
      ['Qualified', 'Proposal Sent', 'Paid Pilot', 'Completed'].includes(l.stage)
    ).length;
    const conversions = sourceLeads.filter((l) =>
      ['Paid Pilot', 'Completed'].includes(l.stage)
    ).length;
    const conversionRatePct =
      sourceLeads.length > 0 ? Math.round((conversions / sourceLeads.length) * 100) : 0;
    return {
      source,
      leads: sourceLeads.length,
      qualified,
      conversions,
      conversionRatePct,
    };
  });

  return {
    businessesRegistered: businessesCount,
    totalLeads: leads.length,
    qualifiedLeads,
    proposalsSent,
    paidPilotsSecured,
    pilotsCompleted,
    totalProjectValue,
    commissionEarned,
    studentPayouts,
    avgUsefulness,
    onTimePct,
    repeatInterestPct,
    avgNps,
    funnel,
    leadSourceBreakdown,
  };
}

export interface ProblemSubmissionInput {
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  location: string;
  industry: string;
  title: string;
  description: string;
  category: string;
  expectedOutcome: string;
  requiredSkills: string[];
  timeline: string;
  budgetMin: number;
  budgetMax: number;
}

export function validateProblemSubmission(
  input: ProblemSubmissionInput
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.businessName.trim()) errors.businessName = 'Business name is required.';
  if (!input.contactName.trim()) errors.contactName = 'Owner or contact name is required.';
  if (!input.phone.trim() || input.phone.trim().length < 8) {
    errors.phone = 'Enter a valid phone or WhatsApp number.';
  }
  if (!validateEmailFormat(input.email)) errors.email = 'Enter a valid email address.';
  if (!input.industry.trim()) errors.industry = 'Industry is required.';
  if (!input.title.trim() || input.title.trim().length < 5) {
    errors.title = 'Enter a clear problem title (at least 5 characters).';
  }
  if (!input.description.trim() || input.description.trim().length < 15) {
    errors.description = 'Describe the business problem (at least 15 characters).';
  }
  if (!input.expectedOutcome.trim()) {
    errors.expectedOutcome = 'Specify the expected outcome.';
  }
  if (!input.requiredSkills || input.requiredSkills.length === 0) {
    errors.requiredSkills = 'Select at least one required skill.';
  }
  if (input.budgetMin <= 0 || input.budgetMax < input.budgetMin) {
    errors.budget = 'Enter a valid INR budget range.';
  }
  return errors;
}

export type WhatsAppTemplateType =
  | 'team_assigned'
  | 'charter_approval'
  | 'deliverable_ready'
  | 'payment_recorded';

export function generateWhatsAppMessage(
  type: WhatsAppTemplateType,
  ctx: {
    recipientName: string;
    businessName: string;
    projectTitle: string;
    extra?: string;
  }
): string {
  switch (type) {
    case 'team_assigned':
      return `Hi ${ctx.recipientName}, you have been matched to the DGU IndustryBridge project "${ctx.projectTitle}" for ${ctx.businessName}. Please log in to IndustryBridge to review the brief and Accept/Decline within 24 hours.${ctx.extra ? ` (${ctx.extra})` : ''}`;
    case 'charter_approval':
      return `Namaste ${ctx.recipientName}, the Project Charter for "${ctx.projectTitle}" (${ctx.businessName}) is ready on DGU IndustryBridge.${ctx.extra ? ` ${ctx.extra}` : ''} Please review the scope, milestones, and fee and click "Approve Charter" so our DGU student team can begin.`;
    case 'deliverable_ready':
      return `Namaste ${ctx.recipientName}, the DGU student team has uploaded the deliverable for "${ctx.projectTitle}" (${ctx.businessName}) on IndustryBridge. Please review it and approve or share revision notes.`;
    case 'payment_recorded':
      return `Namaste ${ctx.recipientName}, thank you! Payment for "${ctx.projectTitle}" (${ctx.businessName}) has been recorded on DGU IndustryBridge${ctx.extra ? ` (Ref: ${ctx.extra})` : ''}. We appreciate your support for DGU student talent.`;
  }
}
