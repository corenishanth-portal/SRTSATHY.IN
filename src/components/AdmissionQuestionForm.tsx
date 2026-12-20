import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Send,
  Lock
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import {
  StudentAdmissionApplicationInput,
  AdmissionApplicationRecord,
  validateStudentAdmissionApplication
} from '../utils/schoolUtils';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';

import { CLASS_SECTION_OPTIONS } from '../constants/admissions';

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
  const { config, configLoading, nextAdmissionNumber, submitAdmissionApplication } = useSchoolConfig();

  const buildEmptyForm = (admNo: string): StudentAdmissionApplicationInput => ({
    studentName: '',
    rollNumber: 'N/A',
    admissionNumber: admNo,
    batch: config.academicYear || '2026–2027',
    gender: 'Male',
    dateOfBirth: '',
    classAndSection: '',
    residenceType: 'Dayscholar',
    parentName: '',
    parentPhone: '',
    parentDateOfBirth: 'N/A',
    address: '',
    userId: 'online-admission',
    password: 'N/A',
    googleMailId: '',
    confirmed: false
  });

  const [formData, setFormData] = useState<StudentAdmissionApplicationInput>(() =>
    buildEmptyForm(nextAdmissionNumber)
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof StudentAdmissionApplicationInput, string>>
  >({});
  const [submittedRecord, setSubmittedRecord] = useState<AdmissionApplicationRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setFormData((prev) => {
      if (!prev.studentName) {
        return { ...prev, admissionNumber: nextAdmissionNumber, batch: config.academicYear };
      }
      return prev;
    });
  }, [nextAdmissionNumber, config.academicYear]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const nextVal = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.permissions.admissionsOpen) {
      setSubmitError(
        config.admissions.closedMessage ||
          `Online admission registration for ${config.academicYear} is currently closed.`
      );
      return;
    }
    const validation = validateStudentAdmissionApplication(formData);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    const { record, error } = await submitAdmissionApplication(formData);
    setSubmitting(false);

    if (error) {
      setSubmitError(`Could not save admission application to database: ${error}`);
      return;
    }

    setSubmittedRecord(record);
    setErrors({});

    const numericMatch = formData.admissionNumber.match(/^AD(\d+)$/i);
    const nextAuto = numericMatch
      ? `AD${parseInt(numericMatch[1], 10) + 1}`
      : nextAdmissionNumber;
    setFormData(buildEmptyForm(nextAuto));
  };

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  if (isStandalonePage && configLoading && typeof window !== 'undefined') {
    return (
      <main className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-5 sm:py-8 px-3 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm px-6 py-5 text-sm font-semibold text-slate-600 dark:text-slate-300">
          Checking admission portal status...
        </div>
      </main>
    );
  }

  if (!config.permissions.admissionsOpen) {
    const closedCard = (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800/80 shadow-sm p-6 sm:p-8 space-y-5 min-w-0 max-w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={logoSrc}
              alt={`${config.name} Official Logo`}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white border-2 border-amber-400/80 shadow-xs crisp-logo animate-logo-zoom-pulse shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 break-words">
                {config.name} · Admissions ({config.academicYear})
              </div>
              {isStandalonePage ? (
                <h1 className="font-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
                  Online Admissions Currently Closed
                </h1>
              ) : (
                <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
                  Online Admissions Currently Closed
                </h2>
              )}
            </div>
          </div>

          {isStandalonePage && onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to Website</span>
            </button>
          )}
        </div>

        <div className="p-5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 space-y-2.5 text-amber-950 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Admission Registration Closed</span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed">
            {config.admissions.closedMessage ||
              `Online admission registration for ${config.academicYear} is currently paused by the school administration.`}
          </p>
          <div className="pt-1 text-xs font-semibold text-amber-900 dark:text-amber-300">
            Admissions Helpline: {config.contact.phoneAdmissions} · {config.contact.emailAdmissions}
          </div>
        </div>
      </div>
    );

    if (!isStandalonePage) {
      return closedCard;
    }

    return (
      <main className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-5 sm:py-8 px-3 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">{closedCard}</div>
      </main>
    );
  }

  const formCard = (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8 space-y-6 min-w-0 max-w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={logoSrc}
            alt={`${config.name} Official Logo`}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white border-2 border-amber-400/80 shadow-xs crisp-logo animate-logo-zoom-pulse shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-amber-400 break-words">
              {config.name} · Admissions ({config.academicYear})
            </div>
            {isStandalonePage ? (
              <h1 className="font-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
                {config.globalCms?.sectionCopy?.applyPageTitle ||
                  'Apply for Admission – Student & Parent Registration'}
              </h1>
            ) : (
              <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
                {config.globalCms?.sectionCopy?.applyPageTitle ||
                  'Apply for Admission – Student & Parent Registration'}
              </h2>
            )}
            {config.globalCms?.sectionCopy?.applyPageSubtitle && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {config.globalCms.sectionCopy.applyPageSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-xs font-bold text-blue-900 dark:text-amber-400 font-mono">
            App No: {formData.admissionNumber}
          </span>
          {isStandalonePage && onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{config.globalCms?.sectionCopy?.backToHomeButton || 'Back to Website'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Submission Error */}
      {submitError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Submission Confirmation */}
      {submittedRecord && (
        <div
          role="region"
          aria-label="Admission Application Submitted Confirmation"
          className="p-4 sm:p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 font-bold text-sm sm:text-base">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Application Submitted Successfully!</span>
            </div>
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200">
              {submittedRecord.admissionNumber} · Ref: {submittedRecord.referenceId}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
            Thank you! <strong>{submittedRecord.studentName}</strong> ({submittedRecord.classAndSection},{' '}
            {submittedRecord.residenceType}) — Parent <strong>{submittedRecord.parentName}</strong> (
            {submittedRecord.parentPhone}) has been sent to the Admin portal for approval.
          </p>
          {onOpenAdmin && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Review in Admin</span>
              </button>
              <button
                type="button"
                onClick={() => setSubmittedRecord(null)}
                className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Part A: Minimum Student Details */}
        <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
            1. Student Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor={`${idPrefix}-studentName`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Student Full Name *
              </label>
              <input
                id={`${idPrefix}-studentName`}
                name="studentName"
                type="text"
                placeholder="Enter student full name"
                value={formData.studentName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.studentName && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.studentName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-classAndSection`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Class Applying For *
              </label>
              <select
                id={`${idPrefix}-classAndSection`}
                name="classAndSection"
                value={formData.classAndSection}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Select class...</option>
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

            <div>
              <label
                htmlFor={`${idPrefix}-dateOfBirth`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Date of Birth *
              </label>
              <input
                id={`${idPrefix}-dateOfBirth`}
                name="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.dateOfBirth}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-gender`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Gender
              </label>
              <select
                id={`${idPrefix}-gender`}
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-residenceType`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Boarding / Day Scholar *
              </label>
              <select
                id={`${idPrefix}-residenceType`}
                name="residenceType"
                value={formData.residenceType}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Dayscholar">Dayscholar</option>
                <option value="Hostel">Hostel</option>
              </select>
            </div>
          </div>
        </div>

        {/* Part B: Parent & Contact Details */}
        <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
            2. Parent &amp; Contact Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor={`${idPrefix}-parentName`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Parent / Guardian Name *
              </label>
              <input
                id={`${idPrefix}-parentName`}
                name="parentName"
                type="text"
                placeholder="Enter parent name"
                value={formData.parentName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Parent Mobile Number *
              </label>
              <input
                id={`${idPrefix}-parentPhone`}
                name="parentPhone"
                type="tel"
                placeholder="+91 98765 43210"
                value={formData.parentPhone}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.parentPhone && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.parentPhone}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-googleMailId`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Email Address (Optional)
              </label>
              <input
                id={`${idPrefix}-googleMailId`}
                name="googleMailId"
                type="email"
                placeholder="parent@example.com"
                value={formData.googleMailId}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor={`${idPrefix}-address`}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Residential Address *
              </label>
              <input
                id={`${idPrefix}-address`}
                name="address"
                type="text"
                placeholder="Door No, Street, Village / Town, District, PIN"
                value={formData.address}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.address && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.address}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Confirmation & Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1 pb-12 sm:pb-2 sm:pr-44">
          <div>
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
                className="w-4 h-4 rounded border-slate-300 text-blue-900 focus:ring-blue-600 cursor-pointer"
              />
              <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                I confirm that the student and parent details entered above are correct.
              </span>
            </label>
            {errors.confirmed && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.confirmed}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`px-7 py-3 rounded-xl font-bold text-sm text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60 ${
              formData.confirmed
                ? 'bg-blue-950 hover:bg-blue-900 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-slate-950 shadow-sm'
                : 'bg-slate-500 hover:bg-slate-600 dark:bg-slate-700'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
          </button>
        </div>
      </form>
    </div>
  );

  if (!isStandalonePage) {
    return formCard;
  }

  return (
    <main className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-5 sm:py-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">{formCard}</div>
    </main>
  );
};
