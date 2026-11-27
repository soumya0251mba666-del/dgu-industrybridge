import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import type {
  CollaborationStatus,
  CollaborationType,
  CustomerInterview,
  DeliverableFileType,
  FacultyCollaboration,
  FinancialAssumptions,
  Lead,
  LeadSource,
  LeadStage,
  Project,
  ProjectCharter,
  ProjectStatus,
  RoleUpgradeRequest,
  StudentProfile,
  User,
  UserRole,
  WorkspaceSnapshot,
} from '../types/models';

// Hold local/demo Bearer token strictly in JS memory; HttpOnly session cookie or Firebase persistence handles reloads.
let memoryToken: string | null = null;

export function getMemoryToken(): string | null {
  return memoryToken;
}

export function setMemoryToken(token: string | null) {
  memoryToken = token;
}

async function resolveAuthHeader(forceRefresh = false): Promise<string | null> {
  if (auth?.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken(forceRefresh);
      if (idToken) return `Bearer ${idToken}`;
    } catch {
      // Fall back to memory token / HttpOnly cookie if token refresh fails
    }
  }
  if (memoryToken) return `Bearer ${memoryToken}`;
  return null;
}

async function requestJson<T>(url: string, options: RequestInit = {}, retryOn401 = true): Promise<T> {
  const customHeaders = (options.headers as Record<string, string>) || {};
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'IndustryBridge-SPA',
    ...customHeaders,
  };
  if (!headers.Authorization) {
    const authHeader = await resolveAuthHeader(false);
    if (authHeader) {
      headers.Authorization = authHeader;
    }
  }
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin',
  });
  if (res.status === 401 && retryOn401 && auth?.currentUser && !customHeaders.Authorization) {
    const refreshed = await resolveAuthHeader(true);
    if (refreshed) {
      return requestJson<T>(
        url,
        {
          ...options,
          headers: {
            ...customHeaders,
            Authorization: refreshed,
          },
        },
        false
      );
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getPublicSummary: () =>
    requestJson<{
      stats: {
        activeStudents: number;
        partnerBusinesses: number;
        projectsCompletedOrActive: number;
        workshopsScheduled?: number;
      };
      testimonials: { id: string; businessName: string; testimonial: string; usefulness: number; onTime: boolean }[];
    }>('/api/public/summary'),

  bookDiscoveryCall: (payload: {
    businessName: string;
    contactName: string;
    phone: string;
    email: string;
    preferredSlot: string;
    topic: string;
  }) => requestJson('/api/public/discovery-booking', { method: 'POST', body: JSON.stringify(payload) }),

  loginWithFirebaseToken: async (idToken: string) => {
    setMemoryToken(null);
    const data = await requestJson<{ user: User }>(
      '/api/auth/firebase',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({}),
      },
      false
    );
    return data.user;
  },

  signup: async (payload: {
    name: string;
    email: string;
    password: string;
    role: 'business' | 'student';
    businessName?: string;
    phone?: string;
    location?: string;
    industry?: string;
    enrollmentNumber?: string;
    programBatch?: string;
  }) => {
    if (auth?.currentUser) {
      await signOut(auth).catch(() => {});
    }
    const data = await requestJson<{ token: string; user: User }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setMemoryToken(data.token);
    return data.user;
  },

  login: async (email: string, password: string) => {
    if (auth?.currentUser) {
      await signOut(auth).catch(() => {});
    }
    const data = await requestJson<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setMemoryToken(data.token);
    return data.user;
  },

  demoLogin: async (role: 'admin' | 'faculty' | 'business' | 'business2' | 'student' | 'student2') => {
    if (auth?.currentUser) {
      await signOut(auth).catch(() => {});
    }
    const data = await requestJson<{ token: string; user: User }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setMemoryToken(data.token);
    return data.user;
  },

  logout: async () => {
    try {
      if (auth?.currentUser) {
        await signOut(auth).catch(() => {});
      }
      await requestJson('/api/auth/logout', { method: 'POST' }, false).catch(() => {});
    } finally {
      setMemoryToken(null);
    }
  },

  me: () => requestJson<{ authenticated: boolean; user: User | null }>('/api/auth/me'),

  requestRoleUpgrade: (payload: {
    requestedRole: 'business' | 'faculty';
    organizationOrDept: string;
    notes: string;
  }) =>
    requestJson<{ request: RoleUpgradeRequest; user: User }>('/api/auth/request-role', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateUserRole: (userId: string, role: 'student' | 'business' | 'faculty') =>
    requestJson<{ user: User }>(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  getWorkspace: () => requestJson<WorkspaceSnapshot>('/api/workspace'),

  toggleShortlistStudent: (studentId: string) =>
    requestJson<{ shortlistedStudentIds: string[] }>('/api/business/shortlist', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),

  createProject: (payload: Record<string, unknown>) =>
    requestJson<{ project: Project }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMyStudentProfile: (payload: Partial<StudentProfile>) =>
    requestJson<{ student: StudentProfile }>('/api/students/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createWorkshop: (payload: {
    title: string;
    type: CollaborationType;
    department: string;
    partnerOrganization?: string;
    date: string;
    capacity: number;
    description: string;
    status?: CollaborationStatus;
  }) =>
    requestJson<{ workshop: FacultyCollaboration }>('/api/faculty/workshops', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateWorkshopStatus: (id: string, status: CollaborationStatus) =>
    requestJson<{ workshop: FacultyCollaboration }>(`/api/faculty/workshops/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  registerForWorkshop: (id: string) =>
    requestJson<{ workshop: FacultyCollaboration }>(`/api/workshops/${id}/register`, {
      method: 'POST',
    }),

  assignTeam: (projectId: string, studentIds: string[], teamLeadId: string) =>
    requestJson<{ project: Project }>(`/api/projects/${projectId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ studentIds, teamLeadId }),
    }),

  respondAssignment: (projectId: string, response: 'Accepted' | 'Declined') =>
    requestJson<{ project: Project }>(`/api/projects/${projectId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ response }),
    }),

  saveCharter: (projectId: string, payload: Partial<ProjectCharter>) =>
    requestJson<{ charter: ProjectCharter }>(`/api/projects/${projectId}/charter`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  approveCharter: (projectId: string) =>
    requestJson<{ charter: ProjectCharter; project: Project }>(
      `/api/projects/${projectId}/charter/approve`,
      { method: 'POST' }
    ),

  updateProjectStatus: (
    projectId: string,
    status: ProjectStatus,
    paymentRef?: string,
    paidAmount?: number
  ) =>
    requestJson<{ project: Project }>(`/api/projects/${projectId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, paymentRef, paidAmount }),
    }),

  submitDeliverable: (
    projectId: string,
    payload: {
      title: string;
      notes: string;
      fileType: DeliverableFileType;
      fileName?: string;
      fileDataUrl?: string;
      externalUrl?: string;
    }
  ) =>
    requestJson(`/api/projects/${projectId}/deliverables`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewDeliverable: (
    deliverableId: string,
    status: 'Approved' | 'Revision Requested',
    reviewComment: string
  ) =>
    requestJson(`/api/deliverables/${deliverableId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reviewComment }),
    }),

  submitFeedback: (
    projectId: string,
    payload: {
      usefulness: number;
      onTime: boolean;
      quality: number;
      wouldPayAgain: boolean;
      nps: number;
      comments: string;
      testimonial: string;
    }
  ) =>
    requestJson(`/api/projects/${projectId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  postMessage: (projectId: string, body: string) =>
    requestJson(`/api/projects/${projectId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  markNotificationRead: (id: string) =>
    requestJson(`/api/notifications/${id}/read`, { method: 'PATCH' }),

  markAllNotificationsRead: () =>
    requestJson('/api/notifications/read-all', { method: 'POST' }),

  createLead: (payload: {
    businessName: string;
    contactName: string;
    phone: string;
    source: LeadSource;
    stage: LeadStage;
    notes: string;
  }) =>
    requestJson<{ lead: Lead }>('/api/admin/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateLead: (id: string, payload: { stage?: LeadStage; notes?: string }) =>
    requestJson<{ lead: Lead }>(`/api/admin/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createInterview: (payload: Omit<CustomerInterview, 'id' | 'createdAt'>) =>
    requestJson<{ interview: CustomerInterview }>('/api/admin/interviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFinancialAssumptions: (payload: FinancialAssumptions) =>
    requestJson<{ financialAssumptions: FinancialAssumptions }>(
      '/api/admin/financial-assumptions',
      { method: 'PUT', body: JSON.stringify(payload) }
    ),
};

export type { UserRole };
