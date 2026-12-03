import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  SCHOOL_CONFIG,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_SCHOOL_LOGO
} from '../data/schoolData';
import {
  resolveGoogleMapsEmbedUrl,
  getNextAdmissionNumber,
  generateEnquiryReference,
  approveAdmissionRecord,
  rejectAdmissionRecord,
  deleteHistoryRecord,
  deleteAllHistoryRecords,
  type AdmissionFormInput,
  type StudentAdmissionApplicationInput,
  type AdmissionApplicationRecord
} from '../utils/schoolUtils';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export type SchoolConfigType = typeof SCHOOL_CONFIG;

export interface SubmittedEnquiryRecord extends AdmissionFormInput {
  referenceId: string;
  submittedAt: string;
}

interface SchoolContextValue {
  config: SchoolConfigType;
  updateConfig: (updater: (prev: SchoolConfigType) => SchoolConfigType) => void;
  saveConfig: (nextConfig: SchoolConfigType) => Promise<{ error: string | null }>;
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
  addEnquiry: (enquiry: SubmittedEnquiryRecord) => Promise<void>;
  deleteEnquiry: (referenceId: string) => Promise<void>;
  pendingAdmissions: AdmissionApplicationRecord[];
  approvalHistory: AdmissionApplicationRecord[];
  rejectionHistory: AdmissionApplicationRecord[];
  nextAdmissionNumber: string;
  submitAdmissionApplication: (
    input: StudentAdmissionApplicationInput
  ) => AdmissionApplicationRecord;
  approveAdmission: (id: string) => Promise<void>;
  rejectAdmission: (id: string) => Promise<void>;
  deletePendingAdmission: (id: string) => Promise<void>;
  deleteApprovalHistoryItem: (id: string) => Promise<void>;
  deleteAllApprovalHistory: () => Promise<void>;
  restoreApprovalHistory: (items: AdmissionApplicationRecord[]) => Promise<void>;
  deleteRejectionHistoryItem: (id: string) => Promise<void>;
  deleteAllRejectionHistory: () => Promise<void>;
  restoreRejectionHistory: (items: AdmissionApplicationRecord[]) => Promise<void>;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function mergeSchoolConfig(parsed: Partial<SchoolConfigType> | null | undefined): SchoolConfigType {
  if (!parsed || typeof parsed !== 'object') return SCHOOL_CONFIG;

  const mergedContact = {
    ...SCHOOL_CONFIG.contact,
    ...(parsed.contact || {})
  };

  if (
    !mergedContact.locationShareLink ||
    mergedContact.locationShareLink.includes('Tambaram+Velachery')
  ) {
    mergedContact.locationShareLink = SCHOOL_CONFIG.contact.locationShareLink;
    mergedContact.googleMapsEmbedUrl = SCHOOL_CONFIG.contact.googleMapsEmbedUrl;
  } else {
    mergedContact.googleMapsEmbedUrl = resolveGoogleMapsEmbedUrl(mergedContact.locationShareLink);
  }

  const mergedAdmissions = {
    ...SCHOOL_CONFIG.admissions,
    ...(parsed.admissions || {}),
    applicationFormTemplate: {
      ...SCHOOL_CONFIG.admissions.applicationFormTemplate,
      ...(parsed.admissions?.applicationFormTemplate || {}),
      fields: Array.isArray(parsed.admissions?.applicationFormTemplate?.fields)
        ? parsed.admissions.applicationFormTemplate.fields
        : SCHOOL_CONFIG.admissions.applicationFormTemplate.fields
    }
  };

  return {
    ...SCHOOL_CONFIG,
    ...parsed,
    logo: parsed.logo || DEFAULT_SCHOOL_LOGO,
    permissions: {
      ...SCHOOL_CONFIG.permissions,
      ...(parsed.permissions || {})
    },
    correspondent: {
      ...SCHOOL_CONFIG.correspondent,
      ...(parsed.correspondent || {})
    },
    contact: mergedContact,
    socials: {
      ...SCHOOL_CONFIG.socials,
      ...(parsed.socials || {})
    },
    admissions: mergedAdmissions,
    heroSlides: Array.isArray(parsed.heroSlides) ? parsed.heroSlides : SCHOOL_CONFIG.heroSlides,
    gallery: Array.isArray(parsed.gallery) ? parsed.gallery : SCHOOL_CONFIG.gallery,
    toppers: Array.isArray(parsed.toppers) ? parsed.toppers : SCHOOL_CONFIG.toppers,
    notices: Array.isArray(parsed.notices) ? parsed.notices : SCHOOL_CONFIG.notices,
    upcomingEvents: Array.isArray(parsed.upcomingEvents)
      ? parsed.upcomingEvents
      : SCHOOL_CONFIG.upcomingEvents,
    testimonials: Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : SCHOOL_CONFIG.testimonials,
    advertisements: Array.isArray(parsed.advertisements)
      ? parsed.advertisements
      : SCHOOL_CONFIG.advertisements,
    additionalDetails: Array.isArray(parsed.additionalDetails)
      ? parsed.additionalDetails
      : SCHOOL_CONFIG.additionalDetails
  };
}

function mapRowToAdmissionRecord(row: Record<string, any>): AdmissionApplicationRecord {
  return {
    id: String(row.id),
    referenceId: String(row.reference_id || ''),
    admissionNumber: String(row.admission_number || ''),
    rollNumber: String(row.roll_number || ''),
    studentName: String(row.student_name || ''),
    batch: String(row.batch || ''),
    gender: (row.gender as 'Male' | 'Female' | 'Other') || 'Male',
    dateOfBirth: String(row.date_of_birth || ''),
    classAndSection: String(row.class_and_section || ''),
    residenceType: (row.residence_type as 'Dayscholar' | 'Hostel') || 'Dayscholar',
    parentName: String(row.parent_name || ''),
    parentPhone: String(row.parent_phone || ''),
    parentDateOfBirth: String(row.parent_date_of_birth || ''),
    address: String(row.address || ''),
    userId: String(row.user_id || ''),
    password: String(row.password || ''),
    googleMailId: String(row.google_mail_id || ''),
    confirmed: Boolean(row.confirmed),
    status: (row.status as 'Pending' | 'Approved' | 'Rejected') || 'Pending',
    submittedAt: String(row.submitted_at || ''),
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined
  };
}

function mapAdmissionRecordToRow(rec: AdmissionApplicationRecord) {
  return {
    id: rec.id,
    reference_id: rec.referenceId,
    admission_number: rec.admissionNumber,
    roll_number: rec.rollNumber,
    student_name: rec.studentName,
    batch: rec.batch,
    gender: rec.gender,
    date_of_birth: rec.dateOfBirth,
    class_and_section: rec.classAndSection,
    residence_type: rec.residenceType,
    parent_name: rec.parentName,
    parent_phone: rec.parentPhone,
    parent_date_of_birth: rec.parentDateOfBirth,
    address: rec.address,
    user_id: rec.userId,
    password: rec.password,
    google_mail_id: rec.googleMailId,
    confirmed: rec.confirmed,
    status: rec.status,
    submitted_at: rec.submittedAt,
    reviewed_at: rec.reviewedAt || null
  };
}

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<SchoolConfigType>(SCHOOL_CONFIG);
  const [adminPassword, setAdminPassword] = useState<string>(DEFAULT_ADMIN_PASSWORD);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [configLoading, setConfigLoading] = useState<boolean>(isSupabaseConfigured);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<SubmittedEnquiryRecord[]>([]);
  const [pendingAdmissions, setPendingAdmissions] = useState<AdmissionApplicationRecord[]>([]);
  const [approvalHistory, setApprovalHistory] = useState<AdmissionApplicationRecord[]>([]);
  const [rejectionHistory, setRejectionHistory] = useState<AdmissionApplicationRecord[]>([]);

  const nextAdmissionNumber = useMemo(() => {
    const allNums = [
      ...pendingAdmissions.map((a) => a.admissionNumber),
      ...approvalHistory.map((a) => a.admissionNumber),
      ...rejectionHistory.map((a) => a.admissionNumber)
    ];
    return getNextAdmissionNumber(allNums);
  }, [pendingAdmissions, approvalHistory, rejectionHistory]);

  // Clean up any legacy localStorage keys from before Supabase migration
  useEffect(() => {
    try {
      const legacyKeys = [
        'srt_school_config_v5',
        'srt_school_admin_pass_v1',
        'srt_school_enquiries_v1',
        'srt_school_pending_admissions_v1',
        'srt_school_approval_history_v1',
        'srt_school_rejection_history_v1',
        'srt_school_last_ad_index_v1'
      ];
      for (const key of legacyKeys) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  }, []);

  // Sync admin-controlled website theme (Light / Dark) to document root
  useEffect(() => {
    const root = document.documentElement;
    if (config.permissions.siteTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.permissions.siteTheme]);

  const fetchSchoolConfig = useCallback(async () => {
    if (!supabase) {
      setConfigLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('school_config')
        .select('data')
        .eq('id', 'main')
        .maybeSingle();

      if (error) {
        setSyncError(error.message);
      } else if (data?.data) {
        setConfig(mergeSchoolConfig(data.data as Partial<SchoolConfigType>));
        setSyncError(null);
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to load school configuration');
    } finally {
      setConfigLoading(false);
    }
  }, []);

  const fetchAdmissions = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('admission_applications')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapRowToAdmissionRecord);
        setPendingAdmissions(mapped.filter((r) => r.status === 'Pending'));
        setApprovalHistory(mapped.filter((r) => r.status === 'Approved'));
        setRejectionHistory(mapped.filter((r) => r.status === 'Rejected'));
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchEnquiries = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setEnquiries(
          data.map((row: Record<string, any>) => ({
            referenceId: String(row.reference_id),
            studentName: String(row.student_name || ''),
            parentName: String(row.parent_name || ''),
            phone: String(row.phone || ''),
            email: String(row.email || ''),
            classApplyingFor: String(row.class_applying_for || ''),
            boardPreference: String(row.board_preference || ''),
            mediumPreference: String(row.medium_preference || ''),
            message: String(row.message || ''),
            submittedAt: String(row.submitted_at || '')
          }))
        );
      }
    } catch {
      // ignore
    }
  }, []);

  // Initial load + Supabase Auth listener + Supabase Realtime live sync
  useEffect(() => {
    fetchSchoolConfig();
    fetchAdmissions();

    const client = supabase;
    if (!client) {
      setAuthLoading(false);
      return;
    }

    client.auth
      .getSession()
      .then(({ data }) => {
        const user = data.session?.user ?? null;
        setAdminUser(user);
        setIsAdminUnlocked(Boolean(user));
        if (user) {
          fetchEnquiries();
        }
      })
      .finally(() => setAuthLoading(false));

    const { data: authSub } = client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setAdminUser(user);
      setIsAdminUnlocked(Boolean(user));
      if (user) {
        fetchEnquiries();
        fetchAdmissions();
      } else {
        setEnquiries([]);
      }
    });

    const channel = client
      .channel('srt-school-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'school_config' },
        (payload) => {
          const newRow = payload.new as { id?: string; data?: Partial<SchoolConfigType> } | null;
          if (newRow?.data && (!newRow.id || newRow.id === 'main')) {
            setConfig(mergeSchoolConfig(newRow.data));
          } else {
            void fetchSchoolConfig();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'admission_applications' },
        () => {
          fetchAdmissions();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'enquiries' },
        () => {
          fetchEnquiries();
        }
      )
      .subscribe();

    // Re-fetch live config whenever the tab regains focus, becomes visible, or hash route changes
    const handleLiveRefresh = () => {
      if (document.visibilityState === 'hidden') return;
      void fetchSchoolConfig();
      void fetchAdmissions();
    };
    window.addEventListener('focus', handleLiveRefresh);
    window.addEventListener('hashchange', handleLiveRefresh);
    document.addEventListener('visibilitychange', handleLiveRefresh);

    return () => {
      authSub.subscription.unsubscribe();
      window.removeEventListener('focus', handleLiveRefresh);
      window.removeEventListener('hashchange', handleLiveRefresh);
      document.removeEventListener('visibilitychange', handleLiveRefresh);
      client.removeChannel(channel);
    };
  }, [fetchSchoolConfig, fetchAdmissions, fetchEnquiries]);

  const persistConfigToSupabase = useCallback(
    async (nextConfig: SchoolConfigType): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase is not configured.' };
      }
      const { error } = await supabase.from('school_config').upsert(
        {
          id: 'main',
          data: nextConfig,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'id' }
      );
      if (error) {
        setSyncError(error.message);
        return { error: error.message };
      }
      setSyncError(null);
      return { error: null };
    },
    []
  );

  const saveConfig = async (nextConfig: SchoolConfigType): Promise<{ error: string | null }> => {
    setConfig(nextConfig);
    return persistConfigToSupabase(nextConfig);
  };

  const updateConfig = (updater: (prev: SchoolConfigType) => SchoolConfigType) => {
    setConfig((prev) => {
      const next = updater(prev);
      void persistConfigToSupabase(next);
      return next;
    });
  };

  const resetConfigToDefaults = async () => {
    setConfig(SCHOOL_CONFIG);
    await persistConfigToSupabase(SCHOOL_CONFIG);
  };

  const signInAdmin = async (
    email: string,
    password: string
  ): Promise<{ error: string | null }> => {
    if (!supabase) {
      return {
        error:
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.'
      };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        return {
          error:
            'Invalid email or password. Make sure this user exists and is confirmed in Supabase Dashboard → Authentication → Users, or use Google Sign-In below.'
        };
      }
      return { error: error.message };
    }
    setAdminUser(data.user ?? null);
    setIsAdminUnlocked(Boolean(data.user));
    await Promise.all([fetchEnquiries(), fetchAdmissions()]);
    return { error: null };
  };

  const signInWithGoogle = async (): Promise<{ error: string | null }> => {
    if (!supabase) {
      return {
        error:
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.'
      };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/#admin`
      }
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  };

  const signOutAdmin = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAdminUser(null);
    setIsAdminUnlocked(false);
    setEnquiries([]);
  };

  const updateAdminPassword = (newPassword: string) => {
    setAdminPassword(newPassword);
  };

  const addEnquiry = async (enquiry: SubmittedEnquiryRecord) => {
    setEnquiries((prev) => [enquiry, ...prev]);
    if (!supabase) return;
    await supabase.from('enquiries').insert({
      reference_id: enquiry.referenceId,
      student_name: enquiry.studentName,
      parent_name: enquiry.parentName,
      phone: enquiry.phone,
      email: enquiry.email,
      class_applying_for: enquiry.classApplyingFor,
      board_preference: enquiry.boardPreference,
      medium_preference: enquiry.mediumPreference,
      message: enquiry.message,
      submitted_at: enquiry.submittedAt
    });
  };

  const deleteEnquiry = async (referenceId: string) => {
    setEnquiries((prev) => prev.filter((item) => item.referenceId !== referenceId));
    if (!supabase) return;
    await supabase.from('enquiries').delete().eq('reference_id', referenceId);
  };

  const submitAdmissionApplication = (
    input: StudentAdmissionApplicationInput
  ): AdmissionApplicationRecord => {
    const totalCount =
      pendingAdmissions.length + approvalHistory.length + rejectionHistory.length + 1;
    const referenceId = generateEnquiryReference(
      input.studentName,
      input.classAndSection,
      totalCount
    );
    const nowStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const record: AdmissionApplicationRecord = {
      ...input,
      id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      referenceId,
      status: 'Pending',
      submittedAt: nowStr
    };

    setPendingAdmissions((prev) => [record, ...prev]);
    if (supabase) {
      void supabase.from('admission_applications').insert(mapAdmissionRecordToRow(record));
    }
    return record;
  };

  const approveAdmission = async (id: string) => {
    const reviewedAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const res = approveAdmissionRecord(pendingAdmissions, approvalHistory, id, reviewedAt);
    setPendingAdmissions(res.pending);
    setApprovalHistory(res.approved);
    if (supabase) {
      await supabase
        .from('admission_applications')
        .update({ status: 'Approved', reviewed_at: reviewedAt })
        .eq('id', id);
    }
  };

  const rejectAdmission = async (id: string) => {
    const reviewedAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const res = rejectAdmissionRecord(pendingAdmissions, rejectionHistory, id, reviewedAt);
    setPendingAdmissions(res.pending);
    setRejectionHistory(res.rejected);
    if (supabase) {
      await supabase
        .from('admission_applications')
        .update({ status: 'Rejected', reviewed_at: reviewedAt })
        .eq('id', id);
    }
  };

  const deletePendingAdmission = async (id: string) => {
    setPendingAdmissions((prev) => deleteHistoryRecord(prev, id));
    if (supabase) {
      await supabase.from('admission_applications').delete().eq('id', id);
    }
  };

  const deleteApprovalHistoryItem = async (id: string) => {
    setApprovalHistory((prev) => deleteHistoryRecord(prev, id));
    if (supabase) {
      await supabase.from('admission_applications').delete().eq('id', id);
    }
  };

  const deleteAllApprovalHistory = async () => {
    setApprovalHistory(deleteAllHistoryRecords());
    if (supabase) {
      await supabase.from('admission_applications').delete().eq('status', 'Approved');
    }
  };

  const restoreApprovalHistory = async (items: AdmissionApplicationRecord[]) => {
    setApprovalHistory(items);
    if (supabase && items.length > 0) {
      await supabase
        .from('admission_applications')
        .upsert(items.map(mapAdmissionRecordToRow), { onConflict: 'id' });
    }
  };

  const deleteRejectionHistoryItem = async (id: string) => {
    setRejectionHistory((prev) => deleteHistoryRecord(prev, id));
    if (supabase) {
      await supabase.from('admission_applications').delete().eq('id', id);
    }
  };

  const deleteAllRejectionHistory = async () => {
    setRejectionHistory(deleteAllHistoryRecords());
    if (supabase) {
      await supabase.from('admission_applications').delete().eq('status', 'Rejected');
    }
  };

  const restoreRejectionHistory = async (items: AdmissionApplicationRecord[]) => {
    setRejectionHistory(items);
    if (supabase && items.length > 0) {
      await supabase
        .from('admission_applications')
        .upsert(items.map(mapAdmissionRecordToRow), { onConflict: 'id' });
    }
  };

  return (
    <SchoolContext.Provider
      value={{
        config,
        updateConfig,
        saveConfig,
        resetConfigToDefaults,
        adminPassword,
        updateAdminPassword,
        isAdminUnlocked,
        setIsAdminUnlocked,
        adminUser,
        authLoading,
        configLoading,
        syncError,
        signInAdmin,
        signInWithGoogle,
        signOutAdmin,
        enquiries,
        addEnquiry,
        deleteEnquiry,
        pendingAdmissions,
        approvalHistory,
        rejectionHistory,
        nextAdmissionNumber,
        submitAdmissionApplication,
        approveAdmission,
        rejectAdmission,
        deletePendingAdmission,
        deleteApprovalHistoryItem,
        deleteAllApprovalHistory,
        restoreApprovalHistory,
        deleteRejectionHistoryItem,
        deleteAllRejectionHistory,
        restoreRejectionHistory
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};

export function useSchoolConfig(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchoolConfig must be used inside SchoolProvider');
  }
  return ctx;
}
