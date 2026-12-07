import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Trash2,
  Download,
  FileSpreadsheet,
  FileText,
  Table,
  Clock,
  RotateCcw,
  UserCheck,
  UserX,
  Inbox,
  Pencil,
  Check,
  X,
  MessageSquare
} from 'lucide-react';
import { useSchoolConfig, type SubmittedEnquiryRecord } from '../context/schoolContextCore';
import {
  AdmissionApplicationRecord,
  generateAdmissionsCsvContent,
  generateAdmissionsExcelContent,
  generateAdmissionsPdfContent,
  generateFullDatabaseExcelContent
} from '../utils/schoolUtils';

interface AdminAdmissionsManagerProps {
  mode?: 'all' | 'applications' | 'messages';
  onToast?: (msg: string) => void;
}

export const AdminAdmissionsManager: React.FC<AdminAdmissionsManagerProps> = ({
  mode = 'all',
  onToast
}) => {
  const {
    config,
    enquiries,
    pendingAdmissions,
    approvalHistory,
    rejectionHistory,
    approveAdmission,
    rejectAdmission,
    updateAdmissionRecord,
    deletePendingAdmission,
    deleteAllPendingAdmissions,
    updateEnquiryRecord,
    deleteEnquiry,
    deleteAllEnquiries,
    deleteApprovalHistoryItem,
    deleteAllApprovalHistory,
    restoreApprovalHistory,
    deleteRejectionHistoryItem,
    deleteAllRejectionHistory,
    restoreRejectionHistory,
    refreshAllFromSupabase
  } = useSchoolConfig();

  const [editingAdmId, setEditingAdmId] = useState<string | null>(null);
  const [admDraft, setAdmDraft] = useState<Partial<AdmissionApplicationRecord>>({});
  const [editingEnqRef, setEditingEnqRef] = useState<string | null>(null);
  const [enqDraft, setEnqDraft] = useState<Partial<SubmittedEnquiryRecord>>({});

  const [lastClearedApprovals, setLastClearedApprovals] = useState<
    AdmissionApplicationRecord[] | null
  >(null);
  const [lastClearedRejections, setLastClearedRejections] = useState<
    AdmissionApplicationRecord[] | null
  >(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const notify = (msg: string) => {
    setExportMessage(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setExportMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const triggerFileDownload = (content: string, filename: string, mimeType: string) => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback
    }
  };

  const buildExportHeader = () => ({
    schoolName: config.name,
    officialRegisteredName: config.officialRegisteredName,
    address: `${config.contact.addressLine1}, ${config.contact.addressLine2}`,
    udiseCode: config.udiseCode,
    establishedYear: config.establishedYear,
    phone: config.contact.phoneAdmissions || config.contact.phonePrimary,
    email: config.contact.emailAdmissions || config.contact.emailGeneral,
    academicYear: config.academicYear,
    logoUrl: config.logo
  });

  const handleExport = (
    historyType: 'approval' | 'rejection',
    format: 'excel' | 'pdf' | 'csv'
  ) => {
    const isApproval = historyType === 'approval';
    const records = isApproval ? approvalHistory : rejectionHistory;
    const title = isApproval
      ? 'Admission Approval History'
      : 'Admission Rejection History';
    const baseFilename = isApproval
      ? 'SRT_School_Approval_History'
      : 'SRT_School_Rejection_History';
    const schoolHeader = buildExportHeader();

    if (format === 'csv') {
      const csv = '\uFEFF' + generateAdmissionsCsvContent(records, title, schoolHeader);
      triggerFileDownload(csv, `${baseFilename}.csv`, 'text/csv;charset=utf-8;');
      notify(
        `${isApproval ? 'Approval History' : 'Rejection History'} exported as CSV (${baseFilename}.csv).`
      );
    } else if (format === 'excel') {
      const excelHtml = generateAdmissionsExcelContent(records, title, schoolHeader);
      triggerFileDownload(
        excelHtml,
        `${baseFilename}.xls`,
        'application/vnd.ms-excel;charset=utf-8;'
      );
      notify(
        `${isApproval ? 'Approval History' : 'Rejection History'} exported as Excel (${baseFilename}.xls).`
      );
    } else {
      const pdfContent = generateAdmissionsPdfContent(records, title, schoolHeader);
      triggerFileDownload(pdfContent, `${baseFilename}.pdf`, 'application/pdf');
      notify(
        `${isApproval ? 'Approval History' : 'Rejection History'} exported as PDF (${baseFilename}.pdf).`
      );
    }
  };

  const handleExportFullDatabaseExcel = () => {
    const allAdmissions = [...pendingAdmissions, ...approvalHistory, ...rejectionHistory];
    const excelHtml = generateFullDatabaseExcelContent({
      schoolName: config.name,
      officialRegisteredName: config.officialRegisteredName,
      udiseCode: config.udiseCode,
      academicYear: config.academicYear,
      boardAndMedium: config.boardAndMedium,
      phonePrimary: config.contact.phonePrimary,
      emailGeneral: config.contact.emailGeneral,
      enquiries,
      admissions: allAdmissions
    });
    triggerFileDownload(
      excelHtml,
      'SRT_School_All_Data.xls',
      'application/vnd.ms-excel;charset=utf-8;'
    );
    notify('All database tables exported to SRT_School_All_Data.xls (Excel).');
  };

  const handleExportFullDatabase = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      source: 'supabase',
      school_config: config,
      enquiries,
      admission_applications: {
        pending: pendingAdmissions,
        approved: approvalHistory,
        rejected: rejectionHistory
      }
    };
    const json = JSON.stringify(backup, null, 2);
    triggerFileDownload(json, 'SRT_School_Full_Database.json', 'application/json;charset=utf-8;');
    notify('Full database exported to SRT_School_Full_Database.json.');
  };

  const handleApprove = (record: AdmissionApplicationRecord) => {
    approveAdmission(record.id);
    notify(
      `Approved admission for ${record.studentName} (${record.admissionNumber}). Stored in Approval History.`
    );
  };

  const handleReject = (record: AdmissionApplicationRecord) => {
    rejectAdmission(record.id);
    notify(
      `Rejected admission for ${record.studentName} (${record.admissionNumber}). Stored in Rejection History.`
    );
  };

  const handleDeleteAllApprovals = () => {
    if (approvalHistory.length === 0) return;
    setLastClearedApprovals(approvalHistory);
    deleteAllApprovalHistory();
    notify('All records deleted from Approval History.');
  };

  const handleUndoDeleteAllApprovals = () => {
    if (!lastClearedApprovals) return;
    restoreApprovalHistory(lastClearedApprovals);
    setLastClearedApprovals(null);
    notify('Approval History restored.');
  };

  const handleDeleteAllRejections = () => {
    if (rejectionHistory.length === 0) return;
    setLastClearedRejections(rejectionHistory);
    deleteAllRejectionHistory();
    notify('All records deleted from Rejection History.');
  };

  const handleUndoDeleteAllRejections = () => {
    if (!lastClearedRejections) return;
    restoreRejectionHistory(lastClearedRejections);
    setLastClearedRejections(null);
    notify('Rejection History restored.');
  };

  return (
    <div className="space-y-6 sm:space-y-8 min-w-0 w-full max-w-full">
      {/* Status Banner for Export / Action Feedback */}
      {exportMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="break-words">{exportMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            className="text-xs underline hover:no-underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ====================================================================
          1. APPLIED ADMISSION DETAILS (PENDING REVIEW: APPROVE OR REJECT)
      ==================================================================== */}
      {mode !== 'messages' && (
      <>
      <div
        aria-label="Pending Admission Applications"
        className="p-3.5 sm:p-6 lg:p-8 rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-500/40 dark:border-amber-500/40 space-y-5 shadow-xs min-w-0 w-full max-w-full"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-white break-words">
                Applied Admission Applications Pending Review ({pendingAdmissions.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                Review student and parent admission applications submitted from the website. Click Approve to store in Approval History or Reject to store in Rejection History.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await refreshAllFromSupabase();
                notify('Refreshed latest applications & database records from Supabase.');
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refresh DB</span>
            </button>
            <button
              type="button"
              onClick={handleExportFullDatabaseExcel}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>All Data (Excel)</span>
            </button>
            <button
              type="button"
              onClick={handleExportFullDatabase}
              className="px-3 py-1.5 rounded-lg bg-blue-950 dark:bg-amber-500 hover:bg-blue-900 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Database (.json)</span>
            </button>
            <span className="px-3 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-mono text-xs font-bold shrink-0">
              Pending: {pendingAdmissions.length}
            </span>
            {pendingAdmissions.length > 0 && (
              <button
                type="button"
                onClick={async () => {
                  await deleteAllPendingAdmissions();
                  notify('Deleted all Pending admission applications from Supabase.');
                }}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete All Pending</span>
              </button>
            )}
          </div>
        </div>

        {pendingAdmissions.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-2">
            <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No Pending Admission Applications
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              When a parent or student clicks &quot;Apply for Admission&quot; on the website and submits the form, their details appear here for Admin approval or rejection.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingAdmissions.map((app) => (
              <div
                key={app.id}
                className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded bg-blue-950 text-amber-400 font-mono text-xs font-bold">
                      {app.admissionNumber}
                    </span>
                    <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {app.studentName}
                    </span>
                    <span className="text-xs font-semibold text-blue-900 dark:text-amber-400">
                      ({app.classAndSection})
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      Roll No: {app.rollNumber}
                    </span>
                  </div>

                  {/* Edit / Approve / Reject / Delete Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {editingAdmId === app.id ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            const { error } = await updateAdmissionRecord(app.id, admDraft);
                            if (error) {
                              notify(`Update failed: ${error}`);
                            } else {
                              setEditingAdmId(null);
                              notify(`Updated ${app.admissionNumber} in Supabase.`);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAdmId(null)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAdmId(app.id);
                          setAdmDraft({
                            studentName: app.studentName,
                            classAndSection: app.classAndSection,
                            dateOfBirth: app.dateOfBirth,
                            gender: app.gender,
                            residenceType: app.residenceType,
                            parentName: app.parentName,
                            parentPhone: app.parentPhone,
                            googleMailId: app.googleMailId,
                            address: app.address
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleApprove(app)}
                      aria-label={`Approve admission for ${app.studentName}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReject(app)}
                      aria-label={`Reject admission for ${app.studentName}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        deletePendingAdmission(app.id);
                        notify(`Removed pending application ${app.admissionNumber} from Supabase.`);
                      }}
                      aria-label={`Delete pending application ${app.admissionNumber}`}
                      className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-red-100 dark:hover:bg-red-950 text-slate-700 dark:text-slate-300 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Detailed Student & Parent Grid (Editable when Edit is clicked) */}
                {editingAdmId === app.id ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs bg-white dark:bg-slate-900 p-4 rounded-xl border border-amber-400/50">
                    <div>
                      <label className="block font-semibold mb-1">Student Name</label>
                      <input
                        type="text"
                        value={admDraft.studentName ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, studentName: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Class Applying For</label>
                      <input
                        type="text"
                        value={admDraft.classAndSection ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, classAndSection: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={admDraft.dateOfBirth ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, dateOfBirth: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Gender</label>
                      <select
                        value={admDraft.gender ?? 'Male'}
                        onChange={(e) =>
                          setAdmDraft((p) => ({
                            ...p,
                            gender: e.target.value as 'Male' | 'Female' | 'Other'
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Boarding / Day Scholar</label>
                      <select
                        value={admDraft.residenceType ?? 'Dayscholar'}
                        onChange={(e) =>
                          setAdmDraft((p) => ({
                            ...p,
                            residenceType: e.target.value as 'Dayscholar' | 'Hostel'
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      >
                        <option value="Dayscholar">Dayscholar</option>
                        <option value="Hostel">Hostel</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Parent Name</label>
                      <input
                        type="text"
                        value={admDraft.parentName ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, parentName: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Parent Phone</label>
                      <input
                        type="text"
                        value={admDraft.parentPhone ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, parentPhone: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Email</label>
                      <input
                        type="text"
                        value={admDraft.googleMailId ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, googleMailId: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Address</label>
                      <input
                        type="text"
                        value={admDraft.address ?? ''}
                        onChange={(e) => setAdmDraft((p) => ({ ...p, address: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Batch &amp; Gender:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {app.batch || 'N/A'} · {app.gender}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Student DOB:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{app.dateOfBirth}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Residence:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{app.residenceType}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Submitted:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{app.submittedAt}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Parent Name:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{app.parentName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Parent Phone:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{app.parentPhone}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Email:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{app.googleMailId || '—'}</strong>
                    </div>
                    {app.address && (
                      <div className="sm:col-span-2 lg:col-span-4">
                        <span className="text-slate-500 dark:text-slate-400">Address:</span>{' '}
                        <strong className="text-slate-900 dark:text-white">{app.address}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ====================================================================
          2. APPROVAL HISTORY (APPROVE HISTORY) WITH DELETE EACH / ALL & EXPORT
      ==================================================================== */}
      <div
        aria-label="Approval History Section"
        className="p-3.5 sm:p-6 lg:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-500/30 dark:border-emerald-500/30 space-y-5 shadow-xs min-w-0 w-full max-w-full"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Approval History ({approvalHistory.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Approved student &amp; parent admissions. Export to Excel, PDF, or CSV, or delete individual / all records.
              </p>
            </div>
          </div>

          {/* Export (Excel, PDF, CSV) + Delete All Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('approval', 'excel')}
              aria-label="Export Approval History to Excel"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('approval', 'pdf')}
              aria-label="Export Approval History to PDF"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-950 hover:bg-blue-900 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('approval', 'csv')}
              aria-label="Export Approval History to CSV"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Table className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteAllApprovals}
              disabled={approvalHistory.length === 0}
              aria-label="Delete All Approval History"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                approvalHistory.length > 0
                  ? 'bg-red-600 hover:bg-red-500 text-white cursor-pointer'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All</span>
            </button>

            {lastClearedApprovals && (
              <button
                type="button"
                onClick={handleUndoDeleteAllApprovals}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Delete All</span>
              </button>
            )}
          </div>
        </div>

        {approvalHistory.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs sm:text-sm text-slate-500">
            No records in Approval History yet. Approve a pending application above to store it here.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-3 font-bold">Adm No</th>
                  <th className="py-3 px-3 font-bold">Roll No</th>
                  <th className="py-3 px-3 font-bold">Student Name</th>
                  <th className="py-3 px-3 font-bold">Class &amp; Section</th>
                  <th className="py-3 px-3 font-bold">Type</th>
                  <th className="py-3 px-3 font-bold">Parent Name &amp; Phone</th>
                  <th className="py-3 px-3 font-bold">Google Mail ID</th>
                  <th className="py-3 px-3 font-bold">Approved On</th>
                  <th className="py-3 px-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950">
                {approvalHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {item.admissionNumber}
                    </td>
                    <td className="py-3 px-3 font-mono">{item.rollNumber}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                      <div>{item.studentName}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.gender} · DOB: {item.dateOfBirth}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold">{item.classAndSection}</div>
                      {item.batch && (
                        <div className="text-[11px] text-slate-500">Batch: {item.batch}</div>
                      )}
                    </td>
                    <td className="py-3 px-3">{item.residenceType}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.parentName}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.parentPhone}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div>{item.googleMailId}</div>
                      <div className="text-[11px] text-slate-500">ID: {item.userId}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {item.reviewedAt || item.submittedAt}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          deleteApprovalHistoryItem(item.id);
                          notify(
                            `Deleted ${item.studentName} (${item.admissionNumber}) from Approval History.`
                          );
                        }}
                        aria-label={`Delete ${item.studentName} from Approval History`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 hover:bg-red-100 font-semibold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ====================================================================
          3. REJECTION HISTORY WITH DELETE EACH / ALL & EXPORT (EXCEL, PDF, CSV)
      ==================================================================== */}
      <div
        aria-label="Rejection History Section"
        className="p-3.5 sm:p-6 lg:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-red-500/30 dark:border-red-500/30 space-y-5 shadow-xs min-w-0 w-full max-w-full"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Rejection History ({rejectionHistory.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rejected student &amp; parent applications. Export to Excel, PDF, or CSV, or delete individual / all records.
              </p>
            </div>
          </div>

          {/* Export (Excel, PDF, CSV) + Delete All Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('rejection', 'excel')}
              aria-label="Export Rejection History to Excel"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('rejection', 'pdf')}
              aria-label="Export Rejection History to PDF"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-950 hover:bg-blue-900 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('rejection', 'csv')}
              aria-label="Export Rejection History to CSV"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Table className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteAllRejections}
              disabled={rejectionHistory.length === 0}
              aria-label="Delete All Rejection History"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                rejectionHistory.length > 0
                  ? 'bg-red-600 hover:bg-red-500 text-white cursor-pointer'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All</span>
            </button>

            {lastClearedRejections && (
              <button
                type="button"
                onClick={handleUndoDeleteAllRejections}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Delete All</span>
              </button>
            )}
          </div>
        </div>

        {rejectionHistory.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs sm:text-sm text-slate-500">
            No records in Rejection History yet. Reject a pending application above to store it here.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-3 font-bold">Adm No</th>
                  <th className="py-3 px-3 font-bold">Roll No</th>
                  <th className="py-3 px-3 font-bold">Student Name</th>
                  <th className="py-3 px-3 font-bold">Class &amp; Section</th>
                  <th className="py-3 px-3 font-bold">Type</th>
                  <th className="py-3 px-3 font-bold">Parent Name &amp; Phone</th>
                  <th className="py-3 px-3 font-bold">Google Mail ID</th>
                  <th className="py-3 px-3 font-bold">Rejected On</th>
                  <th className="py-3 px-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950">
                {rejectionHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors"
                  >
                    <td className="py-3 px-3 font-mono font-bold text-red-600 dark:text-red-400">
                      {item.admissionNumber}
                    </td>
                    <td className="py-3 px-3 font-mono">{item.rollNumber}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                      <div>{item.studentName}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.gender} · DOB: {item.dateOfBirth}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold">{item.classAndSection}</div>
                      {item.batch && (
                        <div className="text-[11px] text-slate-500">Batch: {item.batch}</div>
                      )}
                    </td>
                    <td className="py-3 px-3">{item.residenceType}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.parentName}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.parentPhone}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div>{item.googleMailId}</div>
                      <div className="text-[11px] text-slate-500">ID: {item.userId}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {item.reviewedAt || item.submittedAt}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          deleteRejectionHistoryItem(item.id);
                          notify(
                            `Deleted ${item.studentName} (${item.admissionNumber}) from Rejection History.`
                          );
                        }}
                        aria-label={`Delete ${item.studentName} from Rejection History`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 hover:bg-red-100 font-semibold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </>
      )}

      {/* ====================================================================
          4. RECEIVED WEBSITE MESSAGES & ENQUIRIES (EDIT / DELETE / 20-DAY AUTO-DELETE)
      ==================================================================== */}
      {mode !== 'applications' && (
      <div
        aria-label="Received Messages and Enquiries Section"
        className="p-3.5 sm:p-6 lg:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-blue-500/30 dark:border-blue-500/30 space-y-5 shadow-xs min-w-0 w-full max-w-full"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Received Website Messages &amp; Enquiries ({enquiries.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Messages from &quot;Send Us a Message&quot;. Edit or delete directly in Supabase (auto-deleted after 20 days).
              </p>
            </div>
          </div>

          {enquiries.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                await deleteAllEnquiries();
                notify('Deleted all messages from Supabase.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer self-start lg:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All Messages</span>
            </button>
          )}
        </div>

        {enquiries.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 text-center text-xs text-slate-500">
            No messages or enquiries in database.
          </div>
        ) : (
          <div className="space-y-3">
            {enquiries.map((enq) => (
              <div
                key={enq.referenceId}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-950 text-amber-400">
                      {enq.referenceId}
                    </span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {enq.studentName}
                    </span>
                    <span className="text-xs text-blue-800 dark:text-amber-300 font-semibold">
                      ({enq.classApplyingFor})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {editingEnqRef === enq.referenceId ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            const { error } = await updateEnquiryRecord(enq.referenceId, enqDraft);
                            if (error) {
                              notify(`Update failed: ${error}`);
                            } else {
                              setEditingEnqRef(null);
                              notify(`Updated message ${enq.referenceId} in Supabase.`);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEnqRef(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEnqRef(enq.referenceId);
                          setEnqDraft({
                            studentName: enq.studentName,
                            parentName: enq.parentName,
                            phone: enq.phone,
                            email: enq.email,
                            classApplyingFor: enq.classApplyingFor,
                            message: enq.message
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        await deleteEnquiry(enq.referenceId);
                        notify(`Deleted message ${enq.referenceId} from Supabase.`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 hover:bg-red-100 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {editingEnqRef === enq.referenceId ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white dark:bg-slate-900 p-3 rounded-lg border border-amber-400/50">
                    <div>
                      <label className="block font-semibold mb-1">Sender / Student Name</label>
                      <input
                        type="text"
                        value={enqDraft.studentName ?? ''}
                        onChange={(e) =>
                          setEnqDraft((p) => ({
                            ...p,
                            studentName: e.target.value,
                            parentName: e.target.value
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Phone</label>
                      <input
                        type="text"
                        value={enqDraft.phone ?? ''}
                        onChange={(e) => setEnqDraft((p) => ({ ...p, phone: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Email</label>
                      <input
                        type="text"
                        value={enqDraft.email ?? ''}
                        onChange={(e) => setEnqDraft((p) => ({ ...p, email: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Subject / Class</label>
                      <input
                        type="text"
                        value={enqDraft.classApplyingFor ?? ''}
                        onChange={(e) =>
                          setEnqDraft((p) => ({ ...p, classApplyingFor: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Message</label>
                      <textarea
                        rows={2}
                        value={enqDraft.message ?? ''}
                        onChange={(e) => setEnqDraft((p) => ({ ...p, message: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div>
                      Phone: <strong>{enq.phone}</strong> · Email: <strong>{enq.email}</strong> · Submitted:{' '}
                      <strong>{enq.submittedAt}</strong>
                    </div>
                    {enq.message && (
                      <div className="text-slate-700 dark:text-slate-200 italic">“{enq.message}”</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
};
