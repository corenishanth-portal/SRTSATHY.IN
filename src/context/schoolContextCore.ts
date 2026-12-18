import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { SCHOOL_CONFIG } from '../data/schoolData';
import type {
  AdmissionFormInput,
  StudentAdmissionApplicationInput,
  AdmissionApplicationRecord
} from '../utils/schoolUtils';

export type SchoolConfigType = typeof SCHOOL_CONFIG;

export interface SubmittedEnquiryRecord extends AdmissionFormInput {
  referenceId: string;
  submittedAt: string;
}

export interface SchoolContextValue {
  config: SchoolConfigType;
  updateConfig: (updater: (prev: SchoolConfigType) => SchoolConfigType) => void;
  saveConfig: (nextConfig?: SchoolConfigType) => Promise<{ error: string | null }>;
  syncAlumniToDedicatedTables: (
    nextConfig?: SchoolConfigType
  ) => Promise<{ error: string | null; tablesReady: boolean }>;
  syncMediaToDedicatedTables: (
    nextConfig?: SchoolConfigType
  ) => Promise<{ error: string | null; tablesReady: boolean }>;
  toggleCampusVideoLike: (
    videoId: string,
    delta: 1 | -1
  ) => Promise<{ likesCount: number; error: string | null }>;
  seedDefaultsToSupabase: (preserveCurrent?: boolean) => Promise<{ error: string | null }>;
  resetConfigToDefaults: () => Promise<void>;
  adminPassword: string;
  updateAdminPassword: (newPassword: string) => void;
  isAdminUnlocked: boolean;
  setIsAdminUnlocked: (unlocked: boolean) => void;
  adminUser: User | null;
  authLoading: boolean;
  configLoading: boolean;
  syncError: string | null;
  signInAdmin: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOutAdmin: () => Promise<void>;
  enquiries: SubmittedEnquiryRecord[];
  addEnquiry: (enquiry: SubmittedEnquiryRecord) => Promise<{ error: string | null }>;
  updateEnquiryRecord: (
    referenceId: string,
    updates: Partial<SubmittedEnquiryRecord>
  ) => Promise<{ error: string | null }>;
  deleteEnquiry: (referenceId: string) => Promise<void>;
  deleteAllEnquiries: () => Promise<void>;
  pendingAdmissions: AdmissionApplicationRecord[];
  approvalHistory: AdmissionApplicationRecord[];
  rejectionHistory: AdmissionApplicationRecord[];
  nextAdmissionNumber: string;
  submitAdmissionApplication: (
    input: StudentAdmissionApplicationInput
  ) => Promise<{ record: AdmissionApplicationRecord; error: string | null }>;
  updateAdmissionRecord: (
    id: string,
    updates: Partial<AdmissionApplicationRecord>
  ) => Promise<{ error: string | null }>;
  refreshAllFromSupabase: () => Promise<void>;
  approveAdmission: (id: string) => Promise<void>;
  rejectAdmission: (id: string) => Promise<void>;
  deletePendingAdmission: (id: string) => Promise<void>;
  deleteAllPendingAdmissions: () => Promise<void>;
  deleteApprovalHistoryItem: (id: string) => Promise<void>;
  deleteAllApprovalHistory: () => Promise<void>;
  restoreApprovalHistory: (items: AdmissionApplicationRecord[]) => Promise<void>;
  deleteRejectionHistoryItem: (id: string) => Promise<void>;
  deleteAllRejectionHistory: () => Promise<void>;
  restoreRejectionHistory: (items: AdmissionApplicationRecord[]) => Promise<void>;
}

export const SchoolContext = createContext<SchoolContextValue | null>(null);

export function useSchoolConfig(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchoolConfig must be used inside SchoolProvider');
  }
  return ctx;
}
