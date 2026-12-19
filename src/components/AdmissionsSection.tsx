import React, { useState } from 'react';
import {
  FileText,
  Download,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  ArrowRight
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import {
  generateBlankApplicationFormPdf,
  generateSchoolProspectusPdf
} from '../utils/schoolUtils';
import { AdmissionQuestionForm } from './AdmissionQuestionForm';

interface AdmissionsSectionProps {
  onApplyForAdmission?: () => void;
  onOpenAdmin?: () => void;
}

export const AdmissionsSection: React.FC<AdmissionsSectionProps> = ({
  onApplyForAdmission,
  onOpenAdmin
}) => {
  const { config } = useSchoolConfig();
  const { admissions, permissions } = config;
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const template = admissions.applicationFormTemplate;

  const handleDownloadDocument = (docType: 'prospectus' | 'application') => {
    const isProspectus = docType === 'prospectus';

    // If Admin uploaded a custom PDF file for the Application Form, download that PDF directly
    if (!isProspectus && template?.customPdfDataUrl) {
      try {
        const a = document.createElement('a');
        a.href = template.customPdfDataUrl;
        a.download =
          template.customPdfFileName || 'SRT_Universal_School_Application_Form_2026_27.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch {
        // Fallback below
      }
      setDownloadStatus(
        'Official Application Form (.PDF) downloaded. Ready to fill & print.'
      );
      return;
    }

    const filename = isProspectus
      ? 'SRT_Universal_School_Prospectus_2026_27.pdf'
      : 'SRT_Universal_School_Application_Form_2026_27.pdf';

    const pdfContent = isProspectus
      ? generateSchoolProspectusPdf({
          schoolName: config.name,
          officialRegisteredName: config.officialRegisteredName,
          academicYear: config.academicYear,
          udiseCode: config.udiseCode,
          establishedYear: config.establishedYear,
          schoolType: config.schoolType,
          studentTeacherRatio: config.studentTeacherRatio,
          boardAndMedium: config.boardAndMedium,
          classesOffered: config.classesOffered,
          address: `${config.contact.addressLine1}, ${config.contact.addressLine2}`,
          phone: config.contact.phoneAdmissions,
          email: config.contact.emailAdmissions,
          workingHours: config.contact.workingHours,
          correspondentName: config.correspondent.name,
          feeHighlights: admissions.feeHighlights
        })
      : generateBlankApplicationFormPdf({
          schoolName: config.name,
          officialRegisteredName: config.officialRegisteredName,
          academicYear: config.academicYear,
          udiseCode: config.udiseCode,
          boardAndMedium: config.boardAndMedium,
          classesOffered: config.classesOffered,
          address: `${config.contact.addressLine1}, ${config.contact.addressLine2}`,
          phone: config.contact.phoneAdmissions,
          email: config.contact.emailAdmissions,
          correspondentName: config.correspondent.name,
          requiredDocuments: admissions.requiredDocuments,
          feeHighlights: admissions.feeHighlights,
          template: admissions.applicationFormTemplate
        });

    try {
      const blob = new Blob([pdfContent], { type: 'application/pdf' });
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

    setDownloadStatus(
      isProspectus
        ? 'Official School Prospectus (.PDF) downloaded.'
        : 'Printable Filling Application Form (.PDF only) downloaded.'
    );
  };

  return (
    <section
      id="admissions"
      className="scroll-mt-16 py-8 sm:py-12 lg:py-14 w-full max-w-[100vw] overflow-x-hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Section Header + Downloadable Prospectus & PDF Application Form */}
        <div className="flex flex-col gap-5">
          <div className="max-w-3xl space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-blue-800 dark:text-amber-400 break-words">
              <span>
                Admissions {config.academicYear} · {config.boardAndMedium}
              </span>
              {!permissions.admissionsOpen && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/80 text-[11px] font-bold tracking-normal">
                  <Lock className="w-3 h-3 shrink-0" />
                  Admissions Closed
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight break-words">
              {config.globalCms?.sectionCopy?.admissionsTitle || 'Transparent, Step-by-Step Admission Process'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 break-words">
              {permissions.admissionsOpen ? (
                <>
                  Applications are open for {config.classesOffered}. Download the official
                  fillable/printable <strong>Application Form (PDF Only)</strong>, official
                  prospectus, or complete the online admission registration below.
                </>
              ) : (
                <>
                  Online admission registration for {config.academicYear} ({config.classesOffered})
                  is currently closed. Eligibility criteria, required documents, and official
                  prospectus downloads remain available for reference below.
                </>
              )}
            </p>
          </div>

          {/* Action & PDF Download Buttons */}
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0">
            {onApplyForAdmission && permissions.admissionsOpen && (
              <button
                type="button"
                onClick={onApplyForAdmission}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg bg-blue-950 hover:bg-blue-900 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <span>
                  {config.buttonLabels?.admissionsApplyFullPage || 'Apply for Admission (Full Page)'}
                </span>
                <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
              </button>
            )}

            {permissions.allowDocumentDownloads && (
              <>
                <button
                  type="button"
                  onClick={() => handleDownloadDocument('prospectus')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {config.buttonLabels?.admissionsDownloadProspectus || 'Download Prospectus (PDF)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadDocument('application')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>{config.buttonLabels?.admissionsDownloadForm || 'Application Form (PDF)'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {downloadStatus && (
          <div
            role="status"
            className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-sm flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{downloadStatus}</span>
            </div>
            <button
              type="button"
              onClick={() => setDownloadStatus(null)}
              className="text-xs font-medium underline hover:no-underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 4-Step Admission Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {admissions.steps.map((step) => (
            <div
              key={step.step}
              className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-blue-900 dark:text-amber-400">{step.step}</span>
                  <span className="text-slate-500 dark:text-slate-400">{step.timeline}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Classes, Eligibility & Required Documents Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/60 dark:bg-slate-950/60">
            <div className="px-6 py-4 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Classes Offered &amp; Eligibility Criteria
              </h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {admissions.eligibility.map((item) => (
                <div key={item.level} className="p-5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {item.level}
                    </span>
                    <span className="text-xs text-blue-900 dark:text-amber-400 font-medium">
                      {item.medium}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {item.ageCriteria}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="w-5 h-5 text-blue-900 dark:text-amber-400" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Required Documents for Admission
              </h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {admissions.requiredDocuments.map((doc, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-1" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Fee &amp; Higher Secondary Info: </strong>
              {admissions.feeHighlights}
            </div>
          </div>
        </div>

        {/* Embedded Student & Parent Admission Application Form */}
        <div>
          {!permissions.admissionsOpen ? (
            <div className="p-6 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 space-y-2.5 text-amber-950 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Online Admissions Currently Closed</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">
                {admissions.closedMessage ||
                  `Online admission registration for ${config.academicYear} is currently paused by the school administration.`}
              </p>
              <div className="pt-1 text-xs font-semibold text-amber-900 dark:text-amber-300">
                Admissions Helpline: {config.contact.phoneAdmissions} · {config.contact.emailAdmissions}
              </div>
            </div>
          ) : (
            <AdmissionQuestionForm idPrefix="inline-adm" onOpenAdmin={onOpenAdmin} />
          )}
        </div>
      </div>
    </section>
  );
};
