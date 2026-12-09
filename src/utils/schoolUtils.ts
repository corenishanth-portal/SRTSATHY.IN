import type {
  GalleryCategory,
  GalleryItem,
  AdvertisementItem,
  ApplicationFormTemplate
} from '../data/schoolData';

export interface AdmissionFormInput {
  studentName: string;
  parentName: string;
  phone: string;
  email: string;
  classApplyingFor: string;
  boardPreference: string;
  mediumPreference: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof AdmissionFormInput, string>>;
}

export interface StudentAdmissionApplicationInput {
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  batch: string;
  gender: 'Male' | 'Female' | 'Other';
  dateOfBirth: string;
  classAndSection: string;
  residenceType: 'Dayscholar' | 'Hostel';
  parentName: string;
  parentPhone: string;
  parentDateOfBirth: string;
  address: string;
  userId: string;
  password: string;
  googleMailId: string;
  confirmed: boolean;
}

export interface AdmissionApplicationRecord extends StudentAdmissionApplicationInput {
  id: string;
  referenceId: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  reviewedAt?: string;
}

export interface StudentAdmissionValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof StudentAdmissionApplicationInput, string>>;
}

export interface ContactFormInput {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactFormInput, string>>;
}

/**
 * Computes the next auto-ordered Admission Number (e.g. AD101, AD102, AD103...)
 * based on existing admission numbers across pending, approved, and rejected records.
 */
export function getNextAdmissionNumber(existingNumbers: string[]): string {
  let maxNumber = 100;
  for (const numStr of existingNumbers) {
    const match = (numStr || '').trim().match(/^AD(\d+)$/i);
    if (match && match[1]) {
      const parsed = parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `AD${maxNumber + 1}`;
}

/**
 * Validates the Student & Parent Admission Application inputs (minimum required details).
 */
export function validateStudentAdmissionApplication(
  input: StudentAdmissionApplicationInput
): StudentAdmissionValidationResult {
  const errors: Partial<Record<keyof StudentAdmissionApplicationInput, string>> = {};

  if (!input.studentName || input.studentName.trim().length < 2) {
    errors.studentName = 'Please enter the student full name.';
  }

  if (!input.dateOfBirth || input.dateOfBirth.trim().length === 0) {
    errors.dateOfBirth = 'Date of birth is required.';
  }

  if (!input.classAndSection || input.classAndSection.trim().length === 0) {
    errors.classAndSection = 'Please select the class applying for.';
  }

  if (!input.residenceType || (input.residenceType !== 'Dayscholar' && input.residenceType !== 'Hostel')) {
    errors.residenceType = 'Please select Hostel or Dayscholar.';
  }

  if (!input.parentName || input.parentName.trim().length < 2) {
    errors.parentName = 'Please enter the parent or guardian name.';
  }

  const cleanedPhone = (input.parentPhone || '').replace(/[\s\-()]/g, '');
  if (!cleanedPhone || cleanedPhone.length < 7 || !/^\+?\d{7,15}$/.test(cleanedPhone)) {
    errors.parentPhone = 'Please enter a valid parent mobile number.';
  }

  if (!input.address || input.address.trim().length < 4) {
    errors.address = 'Please enter the residential address.';
  }

  if (!input.confirmed) {
    errors.confirmed = 'Please confirm that the details entered above are correct.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Moves a pending admission application to the Approval History list.
 */
export function approveAdmissionRecord(
  pendingList: AdmissionApplicationRecord[],
  approvedList: AdmissionApplicationRecord[],
  id: string,
  reviewedAt: string
): {
  pending: AdmissionApplicationRecord[];
  approved: AdmissionApplicationRecord[];
  approvedItem: AdmissionApplicationRecord | null;
} {
  const target = pendingList.find((item) => item.id === id) || null;
  if (!target) {
    return { pending: pendingList, approved: approvedList, approvedItem: null };
  }
  const updatedItem: AdmissionApplicationRecord = {
    ...target,
    status: 'Approved',
    reviewedAt
  };
  return {
    pending: pendingList.filter((item) => item.id !== id),
    approved: [updatedItem, ...approvedList],
    approvedItem: updatedItem
  };
}

/**
 * Moves a pending admission application to the Rejection History list.
 */
export function rejectAdmissionRecord(
  pendingList: AdmissionApplicationRecord[],
  rejectedList: AdmissionApplicationRecord[],
  id: string,
  reviewedAt: string
): {
  pending: AdmissionApplicationRecord[];
  rejected: AdmissionApplicationRecord[];
  rejectedItem: AdmissionApplicationRecord | null;
} {
  const target = pendingList.find((item) => item.id === id) || null;
  if (!target) {
    return { pending: pendingList, rejected: rejectedList, rejectedItem: null };
  }
  const updatedItem: AdmissionApplicationRecord = {
    ...target,
    status: 'Rejected',
    reviewedAt
  };
  return {
    pending: pendingList.filter((item) => item.id !== id),
    rejected: [updatedItem, ...rejectedList],
    rejectedItem: updatedItem
  };
}

/**
 * Deletes a single history record by ID.
 */
export function deleteHistoryRecord(
  list: AdmissionApplicationRecord[],
  id: string
): AdmissionApplicationRecord[] {
  return list.filter((item) => item.id !== id);
}

/**
 * Deletes all history records in a list.
 */
export function deleteAllHistoryRecords(): AdmissionApplicationRecord[] {
  return [];
}

function escapeCsvCell(value: string | undefined | null): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(',') || str.includes('"') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates RFC 4180 CSV content for Approval History or Rejection History export.
 */
export interface ExportSchoolHeader {
  schoolName?: string;
  officialRegisteredName?: string;
  address?: string;
  udiseCode?: string;
  establishedYear?: string;
  phone?: string;
  email?: string;
  academicYear?: string;
  logoUrl?: string;
}

const DEFAULT_EXPORT_HEADER: Required<ExportSchoolHeader> = {
  schoolName: 'SRT UNIVERSAL SCHOOL',
  officialRegisteredName: 'SRT Universal Matriculation Higher Secondary School',
  address: 'SRT Gardens, SH-15, Mettupalayam Road, Sathyamangalam, Erode - 638402',
  udiseCode: '33101601003',
  establishedYear: '1999',
  phone: '+91 94433 23000',
  email: 'admissions@srtuniversalschool.edu.in',
  academicYear: '2026-2027',
  logoUrl: ''
};

export function generateAdmissionsCsvContent(
  records: AdmissionApplicationRecord[],
  title = 'Admissions Export Report',
  schoolHeader?: ExportSchoolHeader
): string {
  const hdr = { ...DEFAULT_EXPORT_HEADER, ...(schoolHeader || {}) };
  const introRows = [
    [hdr.schoolName],
    [hdr.officialRegisteredName],
    [`Address: ${hdr.address} | UDISE: ${hdr.udiseCode} | Est: ${hdr.establishedYear}`],
    [`Phone: ${hdr.phone} | Email: ${hdr.email} | Academic Year: ${hdr.academicYear}`],
    [`Report: ${title} | Total Records: ${records.length}`],
    []
  ].map((row) => row.map(escapeCsvCell).join(','));

  const headers = [
    'Admission Number',
    'Roll Number',
    'Student Full Name',
    'Class & Section',
    'Batch',
    'Gender',
    'Date of Birth',
    'Hostel or Dayscholar',
    'Parent Full Name',
    'Parent Phone',
    'Parent DOB',
    'Address',
    'User ID',
    'Google Mail ID',
    'Status',
    'Submitted Date',
    'Reviewed Date'
  ];

  const rows = records.map((rec) =>
    [
      rec.admissionNumber,
      rec.rollNumber,
      rec.studentName,
      rec.classAndSection,
      rec.batch || '-',
      rec.gender,
      rec.dateOfBirth,
      rec.residenceType,
      rec.parentName,
      rec.parentPhone,
      rec.parentDateOfBirth || '-',
      rec.address || '-',
      rec.userId,
      rec.googleMailId,
      rec.status,
      rec.submittedAt,
      rec.reviewedAt || '-'
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [...introRows, headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

function escapeHtml(value: string | undefined | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates an Excel-compatible (.xls) HTML/XML Spreadsheet document for Approval or Rejection History.
 */
export function generateAdmissionsExcelContent(
  records: AdmissionApplicationRecord[],
  title: string,
  schoolHeader?: ExportSchoolHeader
): string {
  const hdr = { ...DEFAULT_EXPORT_HEADER, ...(schoolHeader || {}) };
  const logoImgHtml =
    hdr.logoUrl && (hdr.logoUrl.startsWith('http') || hdr.logoUrl.startsWith('data:'))
      ? `<img src="${escapeHtml(hdr.logoUrl)}" width="58" height="58" style="border-radius:50%;border:2px solid #f59e0b;object-fit:contain;" />`
      : '';

  const rowsHtml = records
    .map(
      (rec, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(rec.admissionNumber)}</td>
        <td>${escapeHtml(rec.rollNumber)}</td>
        <td>${escapeHtml(rec.studentName)}</td>
        <td>${escapeHtml(rec.classAndSection)}</td>
        <td>${escapeHtml(rec.batch || '-')}</td>
        <td>${escapeHtml(rec.gender)}</td>
        <td>${escapeHtml(rec.dateOfBirth)}</td>
        <td>${escapeHtml(rec.residenceType)}</td>
        <td>${escapeHtml(rec.parentName)}</td>
        <td>${escapeHtml(rec.parentPhone)}</td>
        <td>${escapeHtml(rec.parentDateOfBirth || '-')}</td>
        <td>${escapeHtml(rec.address || '-')}</td>
        <td>${escapeHtml(rec.userId)}</td>
        <td>${escapeHtml(rec.googleMailId)}</td>
        <td>${escapeHtml(rec.status)}</td>
        <td>${escapeHtml(rec.submittedAt)}</td>
        <td>${escapeHtml(rec.reviewedAt || '-')}</td>
      </tr>`
    )
    .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <style>
    table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 12px; }
    th { background-color: #0f2547; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
    td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    tr:nth-child(even) td { background-color: #f8fafc; }
    .school-header { background: #0f2547; color: #ffffff; padding: 14px 16px; border-bottom: 3px solid #f59e0b; text-align: center; }
    .school-name { font-size: 18px; font-weight: bold; margin: 4px 0 2px; }
    .school-sub { font-size: 12px; color: #fde68a; font-weight: bold; margin: 2px 0; }
    .school-meta { font-size: 11px; color: #e2e8f0; margin: 2px 0; }
    .title { font-size: 14px; font-weight: bold; color: #0f2547; padding: 10px 0 6px; }
  </style>
</head>
<body>
  <div class="school-header">
    ${logoImgHtml}
    <div class="school-name">${escapeHtml(hdr.schoolName)}</div>
    <div class="school-sub">${escapeHtml(hdr.officialRegisteredName)}</div>
    <div class="school-meta">${escapeHtml(hdr.address)}</div>
    <div class="school-meta">UDISE Code: ${escapeHtml(hdr.udiseCode)} &middot; Est. ${escapeHtml(hdr.establishedYear)} &middot; Ph: ${escapeHtml(hdr.phone)} &middot; Email: ${escapeHtml(hdr.email)}</div>
  </div>
  <div class="title">${escapeHtml(title)} (${escapeHtml(hdr.academicYear)} &middot; Total: ${records.length})</div>
  <table border="1">
    <thead>
      <tr>
        <th>S.No</th>
        <th>Admission No</th>
        <th>Roll No</th>
        <th>Student Full Name</th>
        <th>Class &amp; Section</th>
        <th>Batch</th>
        <th>Gender</th>
        <th>Date of Birth</th>
        <th>Hostel / Dayscholar</th>
        <th>Parent Full Name</th>
        <th>Parent Phone</th>
        <th>Parent DOB</th>
        <th>Address</th>
        <th>User ID</th>
        <th>Google Mail ID</th>
        <th>Status</th>
        <th>Submitted Date</th>
        <th>Reviewed Date</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>`;
}

function sanitizePdfText(text: string): string {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a valid standalone %PDF-1.4 document for Approval History or Rejection History
 * so users can directly download a real PDF file without popup windows.
 */
export function generateAdmissionsPdfContent(
  records: AdmissionApplicationRecord[],
  title: string,
  schoolHeader?: ExportSchoolHeader
): string {
  const hdr = { ...DEFAULT_EXPORT_HEADER, ...(schoolHeader || {}) };
  const lines: string[] = [];
  lines.push('==========================================================================================');
  lines.push(`                        ${hdr.schoolName}`);
  lines.push(`        ${hdr.officialRegisteredName}`);
  lines.push(`  ${hdr.address}`);
  lines.push(`  UDISE: ${hdr.udiseCode} | Est: ${hdr.establishedYear} | Ph: ${hdr.phone} | ${hdr.email}`);
  lines.push('==========================================================================================');
  lines.push(`${title.toUpperCase()} (${hdr.academicYear}) | Total Records: ${records.length}`);
  lines.push('------------------------------------------------------------------------------------------');

  if (records.length === 0) {
    lines.push('No admission records present in this history list.');
  } else {
    records.forEach((rec, idx) => {
      lines.push(
        `${idx + 1}. [${rec.status.toUpperCase()}] Adm No: ${rec.admissionNumber} | Roll No: ${rec.rollNumber} | Student: ${rec.studentName}`
      );
      lines.push(
        `   Class: ${rec.classAndSection} | Batch: ${rec.batch || 'N/A'} | Gender: ${rec.gender} | DOB: ${rec.dateOfBirth} | Type: ${rec.residenceType}`
      );
      lines.push(
        `   Parent: ${rec.parentName} | Phone: ${rec.parentPhone} | Gmail: ${rec.googleMailId} | UserID: ${rec.userId}`
      );
      lines.push(
        `   Address: ${rec.address || 'N/A'} | Submitted: ${rec.submittedAt} | Reviewed: ${rec.reviewedAt || 'N/A'}`
      );
      lines.push('------------------------------------------------------------------------------------------');
    });
  }

  // Build PDF content stream commands
  const streamOps: string[] = ['BT', '/F1 10 Tf', '36 790 Td', '13 TL'];
  const maxLines = Math.min(lines.length, 55);
  for (let i = 0; i < maxLines; i++) {
    const clean = sanitizePdfText(lines[i].slice(0, 96));
    if (i === 0) {
      streamOps.push(`(${clean}) Tj`);
    } else {
      streamOps.push(`T* (${clean}) Tj`);
    }
  }
  streamOps.push('ET');
  const streamData = streamOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

/**
 * Validates the online Admission Enquiry form inputs.
 */
export function validateAdmissionForm(input: AdmissionFormInput): ValidationResult {
  const errors: Partial<Record<keyof AdmissionFormInput, string>> = {};

  if (!input.studentName || input.studentName.trim().length < 2) {
    errors.studentName = 'Please enter the student’s full name (minimum 2 characters).';
  }

  if (!input.parentName || input.parentName.trim().length < 2) {
    errors.parentName = 'Please enter the parent or guardian’s name.';
  }

  const cleanedPhone = (input.phone || '').replace(/[\s\-()]/g, '');
  if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(cleanedPhone) && !/^\+?\d{10,14}$/.test(cleanedPhone)) {
    errors.phone = 'Please enter a valid 10-digit mobile number.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email || !emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.classApplyingFor || input.classApplyingFor.trim() === '') {
    errors.classApplyingFor = 'Please select the class applying for.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validates the Contact Us form inputs.
 */
export function validateContactForm(input: ContactFormInput): ContactValidationResult {
  const errors: Partial<Record<keyof ContactFormInput, string>> = {};

  if (!input.name || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }

  const cleanedPhone = (input.phone || '').replace(/[\s\-()]/g, '');
  if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(cleanedPhone) && !/^\+?\d{10,14}$/.test(cleanedPhone)) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email || !emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.message || input.message.trim().length < 10) {
    errors.message = 'Please enter a message with at least 10 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Filters gallery items by category.
 */
export function filterGalleryItems(items: GalleryItem[], category: GalleryCategory): GalleryItem[] {
  if (category === 'All') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

/**
 * Computes next and previous index for the gallery lightbox with wrap-around.
 */
export function getLightboxIndex(currentIndex: number, total: number, direction: 'next' | 'prev'): number {
  if (total <= 0) return 0;
  if (direction === 'next') {
    return (currentIndex + 1) % total;
  }
  return (currentIndex - 1 + total) % total;
}

/**
 * Generates a deterministic reference number for a submitted admission enquiry.
 */
export function generateEnquiryReference(studentName: string, classApplying: string, index: number): string {
  const cleanInitials = studentName
    .trim()
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() || 'S')
    .join('')
    .slice(0, 2)
    .padEnd(2, 'X');
  const cleanClass = classApplying.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'GEN';
  const serial = String(202600 + index).slice(-4);
  return `SRT-26-${cleanClass}-${cleanInitials}${serial}`;
}

/**
 * Verifies the admin lock password against the currently configured password.
 */
export function verifyAdminPassword(inputPassword: string, currentPassword: string): boolean {
  return inputPassword === currentPassword;
}

export interface PasswordChangeResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates changing the admin lock password (old password, new password, confirm password).
 */
export function validatePasswordChange(
  oldPasswordInput: string,
  currentStoredPassword: string,
  newPasswordInput: string,
  confirmPasswordInput: string
): PasswordChangeResult {
  if (!oldPasswordInput) {
    return { valid: false, error: 'Please enter your current password.' };
  }
  if (oldPasswordInput !== currentStoredPassword) {
    return { valid: false, error: 'Old password is incorrect.' };
  }
  if (!newPasswordInput || newPasswordInput.trim().length < 6) {
    return { valid: false, error: 'New password must be at least 6 characters long.' };
  }
  if (newPasswordInput !== confirmPasswordInput) {
    return { valid: false, error: 'New password and confirm password do not match.' };
  }
  if (newPasswordInput === currentStoredPassword) {
    return { valid: false, error: 'New password must be different from the old password.' };
  }
  return { valid: true };
}

export interface ParsedMapLocation {
  embedUrl: string;
  shareUrl: string;
  label: string;
  coordinates?: string;
  isShortLink: boolean;
}

// Known short-link cache so SRT School's official short link resolves in 0ms even offline
const KNOWN_SHORT_LINKS: Record<string, string> = {
  MKFZvMQ8UKvrshGMA:
    'https://www.google.com/maps/place/SRT+Universal+School/@11.3089232,76.9421433,845m/data=!3m2!1e3!4b1!4m6!3m5!1s0x3ba920c2a33976f1:0x781e8cea2d643643!8m2!3d11.3089232!4d76.9421433!16s%2Fg%2F11cn949187'
};

/**
 * Checks whether a pasted string is a shortened Google Maps URL (maps.app.goo.gl or goo.gl/maps)
 * that may need server-side redirect expansion if not in KNOWN_SHORT_LINKS.
 */
export function isShortGoogleMapsUrl(rawInput: string): boolean {
  const trimmed = (rawInput || '').trim();
  return /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(trimmed);
}

/**
 * Parses any Google Maps URL (including expanded /maps/place/ URLs, /sorry/index?continue= URLs,
 * short links, raw coordinates, or <iframe src="..."> snippets) into embedUrl, shareUrl, and label.
 */
export function parseGoogleMapsInput(rawInput: string, mapType?: 'm' | 'h'): ParsedMapLocation {
  let working = (rawInput || '').trim();
  if (!working) {
    return {
      embedUrl:
        'https://maps.google.com/maps?q=11.3089232,76.9421433+(SRT+Universal+School)&t=h&z=17&ie=UTF8&iwloc=&output=embed',
      shareUrl: 'https://maps.app.goo.gl/MKFZvMQ8UKvrshGMA',
      label: 'SRT Universal School (11.3089232, 76.9421433)',
      coordinates: '11.3089232, 76.9421433',
      isShortLink: false
    };
  }

  const originalInput = working;

  // Check if it matches a known short link token
  for (const [token, expanded] of Object.entries(KNOWN_SHORT_LINKS)) {
    if (working.includes(token)) {
      working = expanded;
      break;
    }
  }

  // Unwrap Google /sorry/index?continue=... wrapper if present
  if (working.includes('google.com/sorry') && working.includes('continue=')) {
    try {
      const sorryUrl = new URL(working);
      const cont = sorryUrl.searchParams.get('continue');
      if (cont) {
        working = decodeURIComponent(cont);
      }
    } catch {
      // ignore
    }
  }

  // 1. If user pasted full <iframe src="..."> HTML snippet
  const iframeSrcMatch = working.match(/src=["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    return {
      embedUrl: iframeSrcMatch[1],
      shareUrl: iframeSrcMatch[1],
      label: 'Custom Embedded Google Map',
      isShortLink: false
    };
  }

  // 2. If already a Google Maps embed URL
  if (working.includes('google.com/maps/embed') || working.includes('output=embed')) {
    return {
      embedUrl: working,
      shareUrl: originalInput.startsWith('http') ? originalInput : working,
      label: 'Embedded Campus Map',
      isShortLink: false
    };
  }

  // 3. If user pasted raw GPS coordinates like "11.3089232, 76.9421433"
  const rawCoordsMatch = working.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (rawCoordsMatch) {
    const lat = rawCoordsMatch[1];
    const lng = rawCoordsMatch[2];
    const coords = `${lat},${lng}`;
    const tParam = mapType || 'h';
    return {
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(coords)}&t=${tParam}&z=17&ie=UTF8&iwloc=&output=embed`,
      shareUrl: `https://www.google.com/maps?q=${coords}`,
      label: `GPS Pin (${lat}, ${lng})`,
      coordinates: `${lat}, ${lng}`,
      isShortLink: false
    };
  }

  // 4. If user pasted a Google Maps URL
  try {
    if (working.startsWith('http://') || working.startsWith('https://')) {
      const url = new URL(working);

      // Extract place name if present in /maps/place/<Name>/
      let placeName = '';
      const placeMatch = url.pathname.match(/\/maps\/place\/([^/]+)/i);
      if (placeMatch && placeMatch[1] && !placeMatch[1].startsWith('@')) {
        placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
      }

      // Extract exact pin coordinates !3d<lat>!4d<lng> first, fallback to @<lat>,<lng>
      const exactPinMatch = working.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
      const atCoordsMatch = working.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
      const lat = exactPinMatch ? exactPinMatch[1] : atCoordsMatch ? atCoordsMatch[1] : '';
      const lng = exactPinMatch ? exactPinMatch[2] : atCoordsMatch ? atCoordsMatch[2] : '';

      // Detect satellite mode (!1e3)
      const isSat = mapType ? mapType === 'h' : working.includes('!1e3');
      const tParam = isSat ? 'h' : '';

      if (lat && lng) {
        const query = placeName ? `${lat},${lng} (${placeName})` : `${lat},${lng}`;
        return {
          embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=${tParam}&z=17&ie=UTF8&iwloc=&output=embed`,
          shareUrl: originalInput,
          label: placeName ? `${placeName} (${lat}, ${lng})` : `GPS (${lat}, ${lng})`,
          coordinates: `${lat}, ${lng}`,
          isShortLink: false
        };
      }

      const daddrParam = url.searchParams.get('daddr') || url.searchParams.get('saddr');
      if (
        daddrParam ||
        working.includes('KfF2OaPCIKk7MUM2ZC3qjB54') ||
        working.includes('South+Rangasamuthram') ||
        working.includes('South Rangasamuthram')
      ) {
        const cleanAddr = daddrParam
          ? daddrParam.replace(/\+/g, ' ').trim()
          : 'SH-15, Mettupalayam Road, South Rangasamuthram, Sathyamangalam, Erode, Tamil Nadu';
        // If it refers to SRT Universal School on SH-15 South Rangasamuthram / Konamoolai, Sathyamangalam
        if (
          cleanAddr.toLowerCase().includes('rangasamuthram') ||
          cleanAddr.toLowerCase().includes('sathyamangalam') ||
          working.includes('KfF2OaPCIKk7MUM2ZC3qjB54')
        ) {
          return {
            embedUrl:
              'https://maps.google.com/maps?q=11.4952,77.2264+(SRT+Universal+School,+SH-15,+Mettupalayam+Road,+South+Rangasamuthram,+Sathyamangalam)&t=h&z=14&ie=UTF8&iwloc=&output=embed',
            shareUrl: originalInput,
            label:
              'SRT Universal School · SRT Gardens, SH-15, Mettupalayam Road, Konamoolai / South Rangasamuthram, Sathyamangalam',
            coordinates: '11.4952, 77.2264',
            isShortLink: false
          };
        }
        return {
          embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(cleanAddr)}&t=${mapType || 'h'}&z=15&ie=UTF8&iwloc=&output=embed`,
          shareUrl: originalInput,
          label: cleanAddr,
          isShortLink: false
        };
      }

      const qParam =
        url.searchParams.get('q') ||
        url.searchParams.get('query') ||
        url.searchParams.get('ll') ||
        url.searchParams.get('destination');
      if (qParam) {
        return {
          embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(qParam)}&t=${tParam}&z=16&ie=UTF8&iwloc=&output=embed`,
          shareUrl: originalInput,
          label: qParam,
          isShortLink: false
        };
      }

      if (placeName) {
        return {
          embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(placeName)}&t=${tParam}&z=16&ie=UTF8&iwloc=&output=embed`,
          shareUrl: originalInput,
          label: placeName,
          isShortLink: false
        };
      }

      // If it's an uncached short link (maps.app.goo.gl/xyz), mark isShortLink: true so caller can expand via /api/resolve-map-link
      if (isShortGoogleMapsUrl(working)) {
        return {
          embedUrl:
            'https://maps.google.com/maps?q=11.4952,77.2264+(SRT+Universal+School,+SH-15,+Mettupalayam+Road,+South+Rangasamuthram,+Sathyamangalam)&t=h&z=14&ie=UTF8&iwloc=&output=embed',
          shareUrl: originalInput,
          label: 'Resolving Google Maps short link...',
          isShortLink: true
        };
      }
    }
  } catch {
    // Fallback below
  }

  return {
    embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(working)}&t=${mapType || ''}&z=15&ie=UTF8&iwloc=&output=embed`,
    shareUrl: originalInput.startsWith('http')
      ? originalInput
      : `https://www.google.com/maps?q=${encodeURIComponent(working)}`,
    label: working,
    isShortLink: false
  };
}

/**
 * Converts a copy-pasted Google Maps live location URL, share URL, GPS coordinates,
 * iframe HTML snippet, or address query into a clean Google Maps embed URL suitable for an <iframe>.
 */
export function resolveGoogleMapsEmbedUrl(rawInput: string): string {
  return parseGoogleMapsInput(rawInput).embedUrl;
}

/**
 * Resolves any pasted location input (URL, coordinates, or address) into a direct
 * shareable Google Maps live location link.
 */
export function resolveGoogleMapsShareUrl(rawInput: string): string {
  return parseGoogleMapsInput(rawInput).shareUrl;
}

// ============================================================================
// ROTATING ADVERTISEMENT POP-UP LOGIC
// ============================================================================

/**
 * Returns only active advertisements from the list.
 */
export function getActiveAdvertisements(ads: AdvertisementItem[]): AdvertisementItem[] {
  if (!Array.isArray(ads)) return [];
  return ads.filter((ad) => ad && ad.active !== false);
}

/**
 * Computes the next advertisement index so each time the web page is opened,
 * a DIFFERENT advertisement is shown sequentially with wrap-around.
 */
export function getNextAdvertisementIndex(
  activeCount: number,
  previousIndex: number | null | undefined
): number {
  if (activeCount <= 0) return 0;
  if (
    previousIndex === null ||
    previousIndex === undefined ||
    Number.isNaN(previousIndex) ||
    previousIndex < 0
  ) {
    return 0;
  }
  return (previousIndex + 1) % activeCount;
}

/**
 * Selects the next rotated advertisement given the full ads list and previous index.
 */
export function selectRotatedAdvertisement(
  ads: AdvertisementItem[],
  previousIndex: number | null | undefined
): {
  ad: AdvertisementItem | null;
  nextIndex: number;
  activeAds: AdvertisementItem[];
} {
  const activeAds = getActiveAdvertisements(ads);
  if (activeAds.length === 0) {
    return { ad: null, nextIndex: 0, activeAds: [] };
  }
  const nextIndex = getNextAdvertisementIndex(activeAds.length, previousIndex);
  return {
    ad: activeAds[nextIndex] || activeAds[0],
    nextIndex,
    activeAds
  };
}

/**
 * Removes an advertisement by ID.
 */
export function removeAdvertisementItem(
  ads: AdvertisementItem[],
  id: string
): AdvertisementItem[] {
  return (ads || []).filter((item) => item.id !== id);
}

// ============================================================================
// PRINTABLE / FILLABLE APPLICATION FORM PDF & PROSPECTUS PDF GENERATORS
// ============================================================================

export interface BlankApplicationFormPdfParams {
  schoolName: string;
  officialRegisteredName?: string;
  academicYear: string;
  udiseCode?: string;
  boardAndMedium: string;
  classesOffered?: string;
  address: string;
  phone: string;
  email: string;
  correspondentName: string;
  requiredDocuments: string[];
  feeHighlights?: string;
  template: ApplicationFormTemplate;
}

function buildStandalonePdfFromLines(lines: string[], fontSize = 9.5, lineHeight = 12.5): string {
  const streamOps: string[] = ['BT', `/F1 ${fontSize} Tf`, '36 802 Td', `${lineHeight} TL`];
  const maxLines = Math.min(lines.length, 61);
  for (let i = 0; i < maxLines; i++) {
    const clean = sanitizePdfText(lines[i].slice(0, 98));
    if (i === 0) {
      streamOps.push(`(${clean}) Tj`);
    } else {
      streamOps.push(`T* (${clean}) Tj`);
    }
  }
  streamOps.push('ET');
  const streamData = streamOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

/**
 * Generates a valid standalone %PDF-1.4 document for the printable / fillable
 * Student Admission Application Form based on the Admin-editable template.
 */
export function generateBlankApplicationFormPdf(params: BlankApplicationFormPdfParams): string {
  const {
    schoolName,
    officialRegisteredName,
    academicYear,
    udiseCode,
    boardAndMedium,
    address,
    phone,
    email,
    correspondentName,
    requiredDocuments,
    template
  } = params;

  const lines: string[] = [];
  lines.push('========================================================================================');
  lines.push((template.formTitle || officialRegisteredName || schoolName).toUpperCase());
  lines.push(
    `${template.formSubtitle || 'STUDENT ADMISSION APPLICATION FORM'} - ACADEMIC YEAR ${academicYear}`
  );
  lines.push(
    `UDISE Code: ${udiseCode || '33101601003'} | Board & Medium: ${boardAndMedium} | Correspondent: ${correspondentName}`
  );
  lines.push(`Campus: ${address}`);
  lines.push(`Phone / WhatsApp: ${phone} | Email: ${email} | [ AFFIX PASSPORT PHOTO ]`);
  lines.push('========================================================================================');

  if (template.instructions) {
    lines.push(`INSTRUCTIONS: ${template.instructions.slice(0, 82)}`);
    if (template.instructions.length > 82) {
      lines.push(`              ${template.instructions.slice(82, 174)}`);
    }
    lines.push('----------------------------------------------------------------------------------------');
  }

  const fields = Array.isArray(template.fields) ? template.fields : [];
  fields.forEach((field) => {
    lines.push(`${field.label}:`);
    lines.push(`   ${field.placeholder}`);
  });

  lines.push('----------------------------------------------------------------------------------------');
  lines.push('REQUIRED DOCUMENTS CHECKLIST (Please tick attached copies):');
  (requiredDocuments || []).slice(0, 6).forEach((doc, idx) => {
    lines.push(` [  ] ${idx + 1}. ${doc}`);
  });

  lines.push('----------------------------------------------------------------------------------------');
  if (template.declarationText) {
    lines.push(`DECLARATION: ${template.declarationText.slice(0, 82)}`);
    if (template.declarationText.length > 82) {
      lines.push(`             ${template.declarationText.slice(82, 174)}`);
    }
  }
  lines.push(
    'Date: ____/____/2026   Place: _______________   Parent/Guardian Signature: _______________'
  );
  lines.push('----------------------------------------------------------------------------------------');
  if (template.officeUseText) {
    lines.push(template.officeUseText.slice(0, 94));
    if (template.officeUseText.length > 94) {
      lines.push(template.officeUseText.slice(94, 188));
    }
  }
  lines.push('========================================================================================');

  return buildStandalonePdfFromLines(lines, 9, 12.2);
}

/**
 * Generates a valid standalone %PDF-1.4 document for the official School Prospectus.
 */
export function generateSchoolProspectusPdf(params: {
  schoolName: string;
  officialRegisteredName?: string;
  academicYear: string;
  udiseCode?: string;
  establishedYear?: string;
  schoolType?: string;
  studentTeacherRatio?: string;
  boardAndMedium: string;
  classesOffered: string;
  address: string;
  phone: string;
  email: string;
  workingHours?: string;
  correspondentName: string;
  feeHighlights: string;
}): string {
  const lines: string[] = [
    '========================================================================================',
    `${(params.officialRegisteredName || params.schoolName).toUpperCase()} - PROSPECTUS ${params.academicYear}`,
    '========================================================================================',
    `Official Name      : ${params.officialRegisteredName || params.schoolName}`,
    `Established        : ${params.establishedYear || '1999'} (Golden Jubilee Year of SRT Bus Transport)`,
    `UDISE Code         : ${params.udiseCode || '33101601003'}`,
    `Correspondent      : ${params.correspondentName}`,
    `Board & Medium     : ${params.boardAndMedium}`,
    `Grades Offered     : ${params.classesOffered}`,
    `School Type        : ${params.schoolType || 'Co-educational, Private Unaided (Day-cum-Residential)'}`,
    `Student-Teacher    : ${params.studentTeacherRatio || 'Approx. 25:1 (~577 students & 22 qualified teachers)'}`,
    '----------------------------------------------------------------------------------------',
    'CAMPUS & FACILITIES OVERVIEW:',
    ' * Boarding & Hostel : Residential / boarding facilities with living accommodation & pastoral care.',
    ' * Classrooms & Tech : Digital boards, projectors, and functional computers for digital learning.',
    ' * Library & Labs    : School library, reading corner, and an official Atal Tinkering Lab.',
    ' * Sports & Health   : Outdoor playground for PE & sports + on-campus medical support.',
    ' * Infrastructure    : Surrounded by greenery inside SRT Gardens, RO water, restrooms & backup power.',
    '----------------------------------------------------------------------------------------',
    'CONTACT & LOCATION:',
    ` * Address           : ${params.address}`,
    ` * Phone / WhatsApp  : ${params.phone}`,
    ` * Official Email    : ${params.email}`,
    ` * Office Hours      : ${params.workingHours || 'Monday - Saturday, 8:30 AM - 5:00 PM (Closed Sundays)'}`,
    '----------------------------------------------------------------------------------------',
    'FEE STRUCTURE & HIGHER SECONDARY NOTE:',
    ` ${params.feeHighlights.slice(0, 90)}`,
    ` ${params.feeHighlights.slice(90, 185)}`,
    '========================================================================================'
  ];
  return buildStandalonePdfFromLines(lines, 9.5, 14);
}

/**
 * Exports ALL database tables (school_config summary, enquiries, and all admission_applications)
 * into a single Excel (.xls) workbook file.
 */
export function generateFullDatabaseExcelContent(params: {
  schoolName: string;
  officialRegisteredName?: string;
  udiseCode?: string;
  academicYear: string;
  boardAndMedium: string;
  phonePrimary: string;
  emailGeneral: string;
  enquiries: Array<{
    referenceId: string;
    studentName: string;
    parentName: string;
    phone: string;
    email: string;
    classApplyingFor: string;
    message: string;
    submittedAt: string;
  }>;
  admissions: AdmissionApplicationRecord[];
}): string {
  const esc = (v: string | number | undefined | null) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const enquiryRows =
    params.enquiries.length === 0
      ? '<tr><td colspan="8">No enquiries recorded yet.</td></tr>'
      : params.enquiries
          .map(
            (e) => `<tr>
              <td>${esc(e.referenceId)}</td>
              <td>${esc(e.studentName)}</td>
              <td>${esc(e.parentName)}</td>
              <td>${esc(e.phone)}</td>
              <td>${esc(e.email)}</td>
              <td>${esc(e.classApplyingFor)}</td>
              <td>${esc(e.message)}</td>
              <td>${esc(e.submittedAt)}</td>
            </tr>`
          )
          .join('');

  const admissionRows =
    params.admissions.length === 0
      ? '<tr><td colspan="11">No admission applications recorded yet.</td></tr>'
      : params.admissions
          .map(
            (a) => `<tr>
              <td>${esc(a.status)}</td>
              <td>${esc(a.admissionNumber)}</td>
              <td>${esc(a.referenceId)}</td>
              <td>${esc(a.studentName)}</td>
              <td>${esc(a.classAndSection)}</td>
              <td>${esc(a.dateOfBirth)}</td>
              <td>${esc(a.gender)}</td>
              <td>${esc(a.residenceType)}</td>
              <td>${esc(a.parentName)}</td>
              <td>${esc(a.parentPhone)}</td>
              <td>${esc(a.submittedAt)}</td>
            </tr>`
          )
          .join('');

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>SRT School Full Database Export</title></head>
<body>
  <h2>1. School Profile (school_config)</h2>
  <table border="1" cellspacing="0" cellpadding="6">
    <tr><th>School Name</th><th>Official Name</th><th>UDISE</th><th>Academic Year</th><th>Board &amp; Medium</th><th>Phone</th><th>Email</th></tr>
    <tr>
      <td>${esc(params.schoolName)}</td>
      <td>${esc(params.officialRegisteredName)}</td>
      <td>${esc(params.udiseCode)}</td>
      <td>${esc(params.academicYear)}</td>
      <td>${esc(params.boardAndMedium)}</td>
      <td>${esc(params.phonePrimary)}</td>
      <td>${esc(params.emailGeneral)}</td>
    </tr>
  </table>
  <br/>
  <h2>2. Admission Applications (admission_applications: Pending, Approved &amp; Rejected)</h2>
  <table border="1" cellspacing="0" cellpadding="6">
    <tr><th>Status</th><th>Admission No</th><th>Reference ID</th><th>Student Name</th><th>Class</th><th>DOB</th><th>Gender</th><th>Boarding</th><th>Parent Name</th><th>Phone</th><th>Submitted At</th></tr>
    ${admissionRows}
  </table>
  <br/>
  <h2>3. Contact Enquiries &amp; Messages (enquiries - Auto-deleted after 20 days)</h2>
  <table border="1" cellspacing="0" cellpadding="6">
    <tr><th>Reference ID</th><th>Student Name</th><th>Parent Name</th><th>Phone</th><th>Email</th><th>Class</th><th>Message</th><th>Submitted At</th></tr>
    ${enquiryRows}
  </table>
</body>
</html>`;
}


