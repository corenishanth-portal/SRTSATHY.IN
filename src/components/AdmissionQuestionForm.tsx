import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { useSchoolConfig } from '../context/SchoolContext';
import {
  StudentAdmissionApplicationInput,
  AdmissionApplicationRecord,
  validateStudentAdmissionApplication
} from '../utils/schoolUtils';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';

export const CLASS_SECTION_OPTIONS = [
  'LKG - Section A',
  'LKG - Section B',
  'UKG - Section A',
  'UKG - Section B',
  'Class I - Section A',
  'Class I - Section B',
  'Class II - Section A',
  'Class III - Section A',
  'Class IV - Section A',
  'Class V - Section A',
  'Class VI - Section A (CBSE)',
  'Class VI - Section B (State Board)',
  'Class VII - Section A (CBSE)',
  'Class VIII - Section A (CBSE)',
  'Class IX - Section A (CBSE)',
  'Class IX - Section B (State Board)',
  'Class X - Section A (CBSE)',
  'Class X - Section B (State Board)',
  'Class XI - Science (CS / Maths)',
  'Class XI - Science (Bio / Maths)',
  'Class XI - Commerce & Accountancy',
  'Class XI - Humanities',
  'Class XII - Science (CS / Maths)',
  'Class XII - Science (Bio / Maths)',
  'Class XII - Commerce & Accountancy'
];

interface AdmissionQuestionFormProps {
  isStandalonePage?: boolean;
  onBackToHome?: () => void;
  onOpenAdmin?: () => void;
  idPrefix?: string;
}

export const AdmissionQuestionForm: React.FC<AdmissionQuestionFormProps> = ({
  isStandalonePage = false,
  onBackToHome,
  onOpenAdmin,
  idPrefix = 'adm-form'
}) => {
  const { config, nextAdmissionNumber, submitAdmissionApplication } = useSchoolConfig();

  const [formData, setFormData] = useState<StudentAdmissionApplicationInput>({
    studentName: '',
    rollNumber: '',
    admissionNumber: nextAdmissionNumber,
    batch: '',
    gender: 'Male',
    dateOfBirth: '',
    classAndSection: '',
    residenceType: 'Dayscholar',
    parentName: '',
    parentPhone: '',
    parentDateOfBirth: '',
    address: '',
    userId: '',
    password: '',
    googleMailId: '',
    confirmed: false
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof StudentAdmissionApplicationInput, string>>
  >({});
  const [submittedRecord, setSubmittedRecord] = useState<AdmissionApplicationRecord | null>(null);

  // Keep admissionNumber synced with next auto-ordered number when form is fresh
  useEffect(() => {
    setFormData((prev) => {
      if (!prev.studentName && !prev.rollNumber) {
        return { ...prev, admissionNumber: nextAdmissionNumber };
      }
      return prev;
    });
  }, [nextAdmissionNumber]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const nextVal =
      type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: nextVal
    }));

    if (errors[name as keyof StudentAdmissionApplicationInput]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateStudentAdmissionApplication(formData);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const created = submitAdmissionApplication(formData);
    setSubmittedRecord(created);
    setErrors({});

    // Reset form with next auto-ordered admission number
    const numericMatch = formData.admissionNumber.match(/^AD(\d+)$/i);
    const nextAuto = numericMatch
      ? `AD${parseInt(numericMatch[1], 10) + 1}`
      : nextAdmissionNumber;

    setFormData({
      studentName: '',
      rollNumber: '',
      admissionNumber: nextAuto,
      batch: '',
      gender: 'Male',
      dateOfBirth: '',
      classAndSection: '',
      residenceType: 'Dayscholar',
      parentName: '',
      parentPhone: '',
      parentDateOfBirth: '',
      address: '',
      userId: '',
      password: '',
      googleMailId: '',
      confirmed: false
    });
  };

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  const formCard = (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 min-w-0 max-w-full overflow-x-hidden">
      {/* Top School Logo & Title Banner inside Question Form */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0">
          <img
            src={logoSrc}
            alt={`${config.name} Official Logo`}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-contain bg-white p-0.5 border-2 border-amber-400/80 shadow-xs contrast-110 saturate-110 animate-logo-zoom-pulse shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-amber-400 break-words">
              {config.name} · Online Admission Portal ({config.academicYear})
            </div>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
              Apply for Admission – Student &amp; Parent Registration
            </h1>
          </div>
        </div>

        {isStandalonePage && onBackToHome && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to School Website</span>
            </button>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin Review Page</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Submission Confirmation Banner */}
      {submittedRecord && (
        <div
          role="region"
          aria-label="Admission Application Submitted Confirmation"
          className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 font-bold text-sm sm:text-base">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Admission Application Sent to Admin for Approval!</span>
            </div>
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200">
              Admission No: {submittedRecord.admissionNumber} · Ref: {submittedRecord.referenceId}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 leading-relaxed">
            Student <strong>{submittedRecord.studentName}</strong> (Roll No:{' '}
            <strong>{submittedRecord.rollNumber}</strong>, Class:{' '}
            <strong>{submittedRecord.classAndSection}</strong>,{' '}
            <strong>{submittedRecord.residenceType}</strong>) and Parent{' '}
            <strong>{submittedRecord.parentName}</strong> ({submittedRecord.parentPhone}, Gmail:{' '}
            <strong>{submittedRecord.googleMailId}</strong>) have been submitted to the Admin Page.
            Once the Admin reviews the application, it will be recorded in{' '}
            <strong>Approval History</strong> or <strong>Rejection History</strong>.
          </p>
          {onOpenAdmin && (
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Open Admin Page to Approve / Reject</span>
              </button>
              <button
                type="button"
                onClick={() => setSubmittedRecord(null)}
                className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline hover:no-underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* ================================================================
            SECTION 1: STUDENT INFORMATION
        ================================================================ */}
        <div className="space-y-5">
          <div className="pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Student Information
            </h2>
          </div>

          {/* Row 1: Student Full Name * */}
          <div>
            <label
              htmlFor={`${idPrefix}-studentName`}
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Student Full Name *
            </label>
            <input
              id={`${idPrefix}-studentName`}
              name="studentName"
              type="text"
              value={formData.studentName}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.studentName && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.studentName}</span>
              </p>
            )}
          </div>

          {/* Row 2: Roll Number * | Admission Number * (Auto-ordered) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-rollNumber`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Roll Number *
              </label>
              <input
                id={`${idPrefix}-rollNumber`}
                name="rollNumber"
                type="text"
                value={formData.rollNumber}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.rollNumber && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.rollNumber}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor={`${idPrefix}-admissionNumber`}
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Admission Number *
                </label>
                <span className="text-xs font-semibold text-blue-600 dark:text-amber-400">
                  Auto-ordered
                </span>
              </div>
              <input
                id={`${idPrefix}-admissionNumber`}
                name="admissionNumber"
                type="text"
                value={formData.admissionNumber}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.admissionNumber && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.admissionNumber}</span>
                </p>
              )}
            </div>
          </div>

          {/* Row 3: Batch (e.g. 2023-2024) | Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-batch`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Batch (e.g. 2023-2024)
              </label>
              <input
                id={`${idPrefix}-batch`}
                name="batch"
                type="text"
                placeholder="Optional"
                value={formData.batch}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-gender`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Gender
              </label>
              <select
                id={`${idPrefix}-gender`}
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Row 4: Date of Birth * | Class & Section * */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
            <div>
              <label
                htmlFor={`${idPrefix}-dateOfBirth`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                id={`${idPrefix}-dateOfBirth`}
                name="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Required for student profile &amp; birthday wishes.
              </p>
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.dateOfBirth}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-classAndSection`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Class &amp; Section *
              </label>
              <select
                id={`${idPrefix}-classAndSection`}
                name="classAndSection"
                value={formData.classAndSection}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Select a class...</option>
                {CLASS_SECTION_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              {errors.classAndSection && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.classAndSection}</span>
                </p>
              )}
            </div>
          </div>

          {/* Row 5: Hostel or Dayscholar * */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-residenceType`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Hostel or Dayscholar *
              </label>
              <select
                id={`${idPrefix}-residenceType`}
                name="residenceType"
                value={formData.residenceType}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Dayscholar">Dayscholar</option>
                <option value="Hostel">Hostel</option>
              </select>
              {errors.residenceType && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.residenceType}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ================================================================
            SECTION 2: PARENT INFORMATION & ACCOUNT
        ================================================================ */}
        <div className="space-y-5 pt-2">
          <div className="pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Parent Information &amp; Account
            </h2>
          </div>

          {/* Row 1: Parent Full Name * | Parent Phone * */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-parentName`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Parent Full Name *
              </label>
              <input
                id={`${idPrefix}-parentName`}
                name="parentName"
                type="text"
                value={formData.parentName}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.parentName && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.parentName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-parentPhone`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Parent Phone *
              </label>
              <input
                id={`${idPrefix}-parentPhone`}
                name="parentPhone"
                type="tel"
                value={formData.parentPhone}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.parentPhone && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.parentPhone}</span>
                </p>
              )}
            </div>
          </div>

          {/* Row 2: Parent Date of Birth (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-parentDateOfBirth`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Parent Date of Birth (Optional)
              </label>
              <input
                id={`${idPrefix}-parentDateOfBirth`}
                name="parentDateOfBirth"
                type="date"
                value={formData.parentDateOfBirth}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Optional, used only for a birthday wish.
              </p>
            </div>
          </div>

          {/* Row 3: Address */}
          <div>
            <label
              htmlFor={`${idPrefix}-address`}
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Address
            </label>
            <input
              id={`${idPrefix}-address`}
              name="address"
              type="text"
              value={formData.address}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Row 4: User ID * | Password * */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-userId`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                User ID *
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2">
                Used for manual login in the user ID space on the login page.
              </p>
              <input
                id={`${idPrefix}-userId`}
                name="userId"
                type="text"
                placeholder="e.g. parent@school.com"
                value={formData.userId}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.userId && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.userId}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-password`}
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Password *
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2">
                Used for manual login with password on the login page.
              </p>
              <input
                id={`${idPrefix}-password`}
                name="password"
                type="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>
          </div>

          {/* Row 5: Sign In with Google Mail ID * */}
          <div>
            <label
              htmlFor={`${idPrefix}-googleMailId`}
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Sign In with Google Mail ID *
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2">
              Exclusively used for &quot;Log in with Google&quot; OAuth SSO. Only valid Gmail addresses (@gmail.com) are accepted.
            </p>
            <input
              id={`${idPrefix}-googleMailId`}
              name="googleMailId"
              type="email"
              placeholder="e.g. parent@gmail.com"
              value={formData.googleMailId}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.googleMailId && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.googleMailId}</span>
              </p>
            )}
          </div>

          {/* Row 6: Confirmation Checkbox */}
          <div className="pt-2">
            <label
              htmlFor={`${idPrefix}-confirmed`}
              className="inline-flex items-center gap-2.5 cursor-pointer select-none"
            >
              <input
                id={`${idPrefix}-confirmed`}
                name="confirmed"
                type="checkbox"
                checked={formData.confirmed}
                onChange={handleChange}
                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-blue-600 cursor-pointer"
              />
              <span className="text-sm text-slate-800 dark:text-slate-200">
                I confirm that all parent and student information entered above is correct.
              </span>
            </label>
            {errors.confirmed && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.confirmed}</span>
              </p>
            )}
          </div>

          {/* Row 7: Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              className={`w-full py-3.5 px-6 rounded-lg font-semibold text-sm text-white transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                formData.confirmed
                  ? 'bg-blue-950 hover:bg-blue-900 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-slate-950 shadow-sm'
                  : 'bg-slate-400 hover:bg-slate-500 dark:bg-slate-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Create Parent &amp; Student</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );

  if (!isStandalonePage) {
    return formCard;
  }

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-5 sm:py-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">{formCard}</div>
    </div>
  );
};
