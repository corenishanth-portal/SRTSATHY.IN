import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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

export type SchoolConfigType = typeof SCHOOL_CONFIG;

export interface SubmittedEnquiryRecord extends AdmissionFormInput {
  referenceId: string;
  submittedAt: string;
}

interface SchoolContextValue {
  config: SchoolConfigType;
  updateConfig: (updater: (prev: SchoolConfigType) => SchoolConfigType) => void;
  resetConfigToDefaults: () => void;
  adminPassword: string;
  updateAdminPassword: (newPassword: string) => void;
  isAdminUnlocked: boolean;
  setIsAdminUnlocked: (unlocked: boolean) => void;
  enquiries: SubmittedEnquiryRecord[];
  addEnquiry: (enquiry: SubmittedEnquiryRecord) => void;
  deleteEnquiry: (referenceId: string) => void;
  pendingAdmissions: AdmissionApplicationRecord[];
  approvalHistory: AdmissionApplicationRecord[];
  rejectionHistory: AdmissionApplicationRecord[];
  nextAdmissionNumber: string;
  submitAdmissionApplication: (
    input: StudentAdmissionApplicationInput
  ) => AdmissionApplicationRecord;
  approveAdmission: (id: string) => void;
  rejectAdmission: (id: string) => void;
  deletePendingAdmission: (id: string) => void;
  deleteApprovalHistoryItem: (id: string) => void;
  deleteAllApprovalHistory: () => void;
  restoreApprovalHistory: (items: AdmissionApplicationRecord[]) => void;
  deleteRejectionHistoryItem: (id: string) => void;
  deleteAllRejectionHistory: () => void;
  restoreRejectionHistory: (items: AdmissionApplicationRecord[]) => void;
}

const STORAGE_KEY_CONFIG = 'srt_school_config_v5';
const STORAGE_KEY_PASSWORD = 'srt_school_admin_pass_v1';
const STORAGE_KEY_ENQUIRIES = 'srt_school_enquiries_v1';
const STORAGE_KEY_PENDING_ADMISSIONS = 'srt_school_pending_admissions_v1';
const STORAGE_KEY_APPROVAL_HISTORY = 'srt_school_approval_history_v1';
const STORAGE_KEY_REJECTION_HISTORY = 'srt_school_rejection_history_v1';

const SchoolContext = createContext<SchoolContextValue | null>(null);

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<SchoolConfigType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (saved) {
        const parsed = JSON.parse(saved);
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
          mergedContact.googleMapsEmbedUrl = resolveGoogleMapsEmbedUrl(
            mergedContact.locationShareLink
          );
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
          about: {
            ...SCHOOL_CONFIG.about,
            ...(parsed.about || {})
          },
          admissions: mergedAdmissions,
          advertisements: Array.isArray(parsed.advertisements)
            ? parsed.advertisements
            : SCHOOL_CONFIG.advertisements,
          additionalDetails: Array.isArray(parsed.additionalDetails)
            ? parsed.additionalDetails
            : SCHOOL_CONFIG.additionalDetails
        };
      }
    } catch {
      // Fallback to default config
    }
    return SCHOOL_CONFIG;
  });

  const [adminPassword, setAdminPassword] = useState<string>(() => {
    try {
      const savedPass = localStorage.getItem(STORAGE_KEY_PASSWORD);
      return savedPass || DEFAULT_ADMIN_PASSWORD;
    } catch {
      return DEFAULT_ADMIN_PASSWORD;
    }
  });

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);

  const [enquiries, setEnquiries] = useState<SubmittedEnquiryRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ENQUIRIES);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [pendingAdmissions, setPendingAdmissions] = useState<AdmissionApplicationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PENDING_ADMISSIONS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [approvalHistory, setApprovalHistory] = useState<AdmissionApplicationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_APPROVAL_HISTORY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [rejectionHistory, setRejectionHistory] = useState<AdmissionApplicationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REJECTION_HISTORY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  const nextAdmissionNumber = useMemo(() => {
    const allNums = [
      ...pendingAdmissions.map((a) => a.admissionNumber),
      ...approvalHistory.map((a) => a.admissionNumber),
      ...rejectionHistory.map((a) => a.admissionNumber)
    ];
    return getNextAdmissionNumber(allNums);
  }, [pendingAdmissions, approvalHistory, rejectionHistory]);

  // Sync admin-controlled website theme (Light / Dark) to document root
  useEffect(() => {
    const root = document.documentElement;
    if (config.permissions.siteTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.permissions.siteTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PASSWORD, adminPassword);
    } catch {
      // Ignore
    }
  }, [adminPassword]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ENQUIRIES, JSON.stringify(enquiries));
    } catch {
      // Ignore
    }
  }, [enquiries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PENDING_ADMISSIONS, JSON.stringify(pendingAdmissions));
    } catch {
      // Ignore
    }
  }, [pendingAdmissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_APPROVAL_HISTORY, JSON.stringify(approvalHistory));
    } catch {
      // Ignore
    }
  }, [approvalHistory]);

  // Live cross-tab sync so changes made in #admin immediately update any open official web page tab
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEY_CONFIG) {
          const parsed = JSON.parse(e.newValue);
          setConfig((prev) => ({
            ...SCHOOL_CONFIG,
            ...prev,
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
            contact: {
              ...SCHOOL_CONFIG.contact,
              ...(parsed.contact || {})
            },
            socials: {
              ...SCHOOL_CONFIG.socials,
              ...(parsed.socials || {})
            }
          }));
        } else if (e.key === STORAGE_KEY_PASSWORD) {
          setAdminPassword(e.newValue);
        } else if (e.key === STORAGE_KEY_ENQUIRIES) {
          setEnquiries(JSON.parse(e.newValue));
        } else if (e.key === STORAGE_KEY_PENDING_ADMISSIONS) {
          setPendingAdmissions(JSON.parse(e.newValue));
        } else if (e.key === STORAGE_KEY_APPROVAL_HISTORY) {
          setApprovalHistory(JSON.parse(e.newValue));
        } else if (e.key === STORAGE_KEY_REJECTION_HISTORY) {
          setRejectionHistory(JSON.parse(e.newValue));
        }
      } catch {
        // Ignore malformed storage updates
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REJECTION_HISTORY, JSON.stringify(rejectionHistory));
    } catch {
      // Ignore
    }
  }, [rejectionHistory]);

  const updateConfig = (updater: (prev: SchoolConfigType) => SchoolConfigType) => {
    setConfig((prev) => updater(prev));
  };

  const resetConfigToDefaults = () => {
    setConfig(SCHOOL_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY_CONFIG);
    } catch {
      // Ignore
    }
  };

  const updateAdminPassword = (newPassword: string) => {
    setAdminPassword(newPassword);
  };

  const addEnquiry = (enquiry: SubmittedEnquiryRecord) => {
    setEnquiries((prev) => [enquiry, ...prev]);
  };

  const deleteEnquiry = (referenceId: string) => {
    setEnquiries((prev) => prev.filter((item) => item.referenceId !== referenceId));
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
    return record;
  };

  const approveAdmission = (id: string) => {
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
  };

  const rejectAdmission = (id: string) => {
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
  };

  const deletePendingAdmission = (id: string) => {
    setPendingAdmissions((prev) => deleteHistoryRecord(prev, id));
  };

  const deleteApprovalHistoryItem = (id: string) => {
    setApprovalHistory((prev) => deleteHistoryRecord(prev, id));
  };

  const deleteAllApprovalHistory = () => {
    setApprovalHistory(deleteAllHistoryRecords());
  };

  const restoreApprovalHistory = (items: AdmissionApplicationRecord[]) => {
    setApprovalHistory(items);
  };

  const deleteRejectionHistoryItem = (id: string) => {
    setRejectionHistory((prev) => deleteHistoryRecord(prev, id));
  };

  const deleteAllRejectionHistory = () => {
    setRejectionHistory(deleteAllHistoryRecords());
  };

  const restoreRejectionHistory = (items: AdmissionApplicationRecord[]) => {
    setRejectionHistory(items);
  };

  return (
    <SchoolContext.Provider
      value={{
        config,
        updateConfig,
        resetConfigToDefaults,
        adminPassword,
        updateAdminPassword,
        isAdminUnlocked,
        setIsAdminUnlocked,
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
    throw new Error('useSchoolConfig must be used within a SchoolProvider');
  }
  return ctx;
}
