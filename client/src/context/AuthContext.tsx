import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type ModuleId =
  | 'recruitment-kym'
  | 'brand-training'
  | 'marketing-tools'
  | 'crm-erp'
  | 'inventory-movement'
  | 'shotora-ai';

export interface WorkspaceMarketer {
  id: string;
  name: string;
  role: string;
  territory: string;
  kymStatus: 'Verified' | 'Pending';
  qrId: string;
}

export interface WorkspaceLead {
  id: string;
  clientName: string;
  channel: 'ShotoraAI WhatsApp' | 'ShotoraAI Phone' | 'Web Chat' | 'Field Marketer' | 'Email Campaign';
  stage: 'New' | 'Qualified' | 'Proposal' | 'Closed Won';
  value: number;
  assignedTo: string;
}

export interface WorkspaceCampaign {
  id: string;
  name: string;
  tool: 'Email Engine' | 'E-Brochure' | 'AI Digital Engine' | 'AI Social Media' | 'E-Flyer';
  status: 'Active' | 'Scheduled' | 'Draft';
  reach: string;
}

export interface WorkspaceInventoryItem {
  id: string;
  sku: string;
  product: string;
  warehouseStock: number;
  allocatedToMarketers: number;
  unitPrice?: number;
  status: 'Healthy' | 'Low Stock';
  updatedAt?: string;
}

export interface WorkspaceTrainingModule {
  id: string;
  title: string;
  category: string;
  progressPct: number;
  status: string;
  updatedAt?: string;
}

export interface CompanyProfile {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  industry?: string;
  createdAt: string;
  trialEndsAt: string;
  subscriptionStatus: 'trial' | 'active';
  subscriptionTier: 'growth' | 'scale' | 'enterprise' | null;
  billingCycle: 'weekly' | 'monthly' | 'annual' | null;
  subscribedAt: string | null;
  workspace: {
    marketers: WorkspaceMarketer[];
    leads: WorkspaceLead[];
    campaigns: WorkspaceCampaign[];
    inventory: WorkspaceInventoryItem[];
    training?: WorkspaceTrainingModule[];
    shotoraChannels: {
      phoneNumber: string;
      whatsappLine: string;
      webChatStatus: 'Active' | 'Pending Setup';
      avgResponseSec: number;
    };
  };
}

export interface AccessState {
  effectiveStatus: 'trial' | 'limited' | 'active';
  isTrialActive: boolean;
  isSubscribed: boolean;
  trialEndsAt: string;
  trialDaysRemaining: number;
  trialHoursRemaining: number;
  unlockedModules: ModuleId[];
  lockedModules: ModuleId[];
  allowedAfterTrialCount: number;
}

interface RegisterInput {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  industry?: string;
  password: string;
}

export interface EmployeeSession {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextValue {
  company: CompanyProfile | null;
  access: AccessState | null;
  employee: EmployeeSession | null;
  permissions: string[];
  hasPermission: (...anyOf: string[]) => boolean;
  token: string | null;
  loading: boolean;
  register: (input: RegisterInput) => Promise<{
    ok: boolean;
    requiresVerification?: boolean;
    email?: string;
    message?: string;
  }>;
  verifyOtp: (email: string, otp: string) => Promise<{ ok: boolean; message?: string }>;
  resendOtp: (email: string) => Promise<{ ok: boolean; message?: string }>;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; requiresVerification?: boolean; email?: string; message?: string }>;
  logout: () => void;
  activateSubscription: (
    tier: 'growth' | 'scale' | 'enterprise',
    billingCycle: 'weekly' | 'monthly' | 'annual'
  ) => Promise<{ ok: boolean; message?: string }>;
  mutateWorkspace: (
    moduleId: ModuleId,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; message?: string }>;
  refreshProfile: () => Promise<void>;
}

const TOKEN_KEY = 'pryce_auth_token';

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [access, setAccess] = useState<AccessState | null>(null);
  const [employee, setEmployee] = useState<EmployeeSession | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(!!localStorage.getItem(TOKEN_KEY));

  const hasPermission = useCallback(
    (...anyOf: string[]) => {
      if (!employee) return true;
      if (anyOf.length === 0) return false;
      return anyOf.some((p) => permissions.includes(p));
    },
    [employee, permissions]
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setCompany(null);
    setAccess(null);
    setEmployee(null);
    setPermissions([]);
  }, []);

  const logout = useCallback(() => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (activeToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` }
      }).catch(() => {});
    }
    clearSession();
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (res.status === 401) {
        clearSession();
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && data.company) {
        setCompany(data.company);
        setAccess(data.access);
        setEmployee(data.employee || null);
        setPermissions(Array.isArray(data.permissions) ? data.permissions : []);
      }
    } catch {
      // Preserve persistent session on transient network errors
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const register = async (input: RegisterInput) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { ok: false, message: data.message || 'Registration failed.' };
      }
      if (data.requiresVerification) {
        return {
          ok: true,
          requiresVerification: true,
          email: data.email || input.email,
          message: data.message
        };
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setCompany(data.company);
      setAccess(data.access);
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, message: 'Unable to reach registration server. Please try again.' };
    }
  };

  const verifyOtp = async (email: string, otp: string) => {
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { ok: false, message: data.message || 'Invalid verification code.' };
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setCompany(data.company);
      setAccess(data.access);
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, message: 'Unable to reach verification server. Please try again.' };
    }
  };

  const resendOtp = async (email: string) => {
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { ok: false, message: data.message || 'Could not resend verification code.' };
      }
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, message: 'Network error resending verification code.' };
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          ok: false,
          requiresVerification: Boolean(data.requiresVerification),
          email: data.email || email,
          message: data.message || 'Invalid credentials.'
        };
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setCompany(data.company);
      setAccess(data.access);
      setEmployee(data.employee || null);
      setPermissions(Array.isArray(data.permissions) ? data.permissions : []);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Unable to reach login server. Please try again.' };
    }
  };

  const activateSubscription = async (
    tier: 'growth' | 'scale' | 'enterprise',
    billingCycle: 'weekly' | 'monthly' | 'annual'
  ) => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken) return { ok: false, message: 'Please log in first.' };
    try {
      const res = await fetch('/api/dashboard/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({ tier, billingCycle })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { ok: false, message: data.message || 'Could not activate subscription.' };
      }
      setCompany(data.company);
      setAccess(data.access);
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, message: 'Network error activating subscription.' };
    }
  };

  const mutateWorkspace = async (moduleId: ModuleId, payload: Record<string, unknown>) => {
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (!activeToken) return { ok: false, message: 'Please log in first.' };
    try {
      const res = await fetch(`/api/dashboard/workspace/${moduleId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.access) setAccess(data.access);
        return { ok: false, message: data.message || 'Action blocked.' };
      }
      if (data.company) setCompany(data.company);
      if (data.access) setAccess(data.access);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Network error updating workspace.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        company,
        access,
        employee,
        permissions,
        hasPermission,
        token,
        loading,
        register,
        verifyOtp,
        resendOtp,
        login,
        logout,
        activateSubscription,
        mutateWorkspace,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
