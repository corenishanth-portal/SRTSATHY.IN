import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAdmissionForm,
  validateContactForm,
  filterGalleryItems,
  getLightboxIndex,
  generateEnquiryReference,
  verifyAdminPassword,
  validatePasswordChange,
  resolveGoogleMapsEmbedUrl,
  resolveGoogleMapsShareUrl,
  getNextAdmissionNumber,
  validateStudentAdmissionApplication,
  approveAdmissionRecord,
  rejectAdmissionRecord,
  deleteHistoryRecord,
  deleteAllHistoryRecords,
  generateAdmissionsCsvContent,
  generateAdmissionsExcelContent,
  generateAdmissionsPdfContent,
  getActiveAdvertisements,
  getNextAdvertisementIndex,
  selectRotatedAdvertisement,
  removeAdvertisementItem,
  generateBlankApplicationFormPdf,
  generateSchoolProspectusPdf,
  type AdmissionApplicationRecord
} from './schoolUtils';
import {
  SCHOOL_CONFIG,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_SCHOOL_LOGO,
  DEFAULT_GOOGLE_MAPS_SHARE_LINK
} from '../data/schoolData';

test('SCHOOL_CONFIG uses official SRT Universal School logo and Sathyamangalam UDISE 33101601003 details', () => {
  assert.equal(SCHOOL_CONFIG.logo, DEFAULT_SCHOOL_LOGO);
  assert.equal(DEFAULT_SCHOOL_LOGO, '/assets/aistudio/srt_logo_0bf6b9de.jpg');
  assert.equal(SCHOOL_CONFIG.udiseCode, '33101601003');
  assert.equal(SCHOOL_CONFIG.establishedYear, '1999');
  assert.equal(SCHOOL_CONFIG.contact.phonePrimary, '+91 94433 23000');
});

test('selectRotatedAdvertisement rotates to a different advertisement each time the page is opened', () => {
  const ads = SCHOOL_CONFIG.advertisements;
  assert.ok(ads.length >= 4);

  const active = getActiveAdvertisements(ads);
  assert.equal(active.length, ads.length);

  // First open (no previous index) -> index 0
  const open1 = selectRotatedAdvertisement(ads, null);
  assert.equal(open1.nextIndex, 0);
  assert.equal(open1.ad?.id, ads[0].id);

  // Second open -> index 1 (different advertisement!)
  const open2 = selectRotatedAdvertisement(ads, open1.nextIndex);
  assert.equal(open2.nextIndex, 1);
  assert.equal(open2.ad?.id, ads[1].id);
  assert.notEqual(open2.ad?.id, open1.ad?.id);

  // Third open -> index 2
  const open3 = selectRotatedAdvertisement(ads, open2.nextIndex);
  assert.equal(open3.nextIndex, 2);
  assert.equal(open3.ad?.id, ads[2].id);

  // Fourth open -> index 3
  const open4 = selectRotatedAdvertisement(ads, open3.nextIndex);
  assert.equal(open4.nextIndex, 3);
  assert.equal(open4.ad?.id, ads[3].id);

  // Fifth open wraps around to index 0
  const open5 = selectRotatedAdvertisement(ads, open4.nextIndex);
  assert.equal(open5.nextIndex, 0);
  assert.equal(open5.ad?.id, ads[0].id);

  // Removing an ad reduces the list
  const afterRemove = removeAdvertisementItem(ads, ads[0].id);
  assert.equal(afterRemove.length, ads.length - 1);
  assert.equal(getNextAdvertisementIndex(0, null), 0);
});

test('generateBlankApplicationFormPdf and generateSchoolProspectusPdf produce valid %PDF-1.4 documents with editable template fields', () => {
  const appFormPdf = generateBlankApplicationFormPdf({
    schoolName: SCHOOL_CONFIG.name,
    officialRegisteredName: SCHOOL_CONFIG.officialRegisteredName,
    academicYear: SCHOOL_CONFIG.academicYear,
    udiseCode: SCHOOL_CONFIG.udiseCode,
    boardAndMedium: SCHOOL_CONFIG.boardAndMedium,
    address: `${SCHOOL_CONFIG.contact.addressLine1}, ${SCHOOL_CONFIG.contact.addressLine2}`,
    phone: SCHOOL_CONFIG.contact.phoneAdmissions,
    email: SCHOOL_CONFIG.contact.emailAdmissions,
    correspondentName: SCHOOL_CONFIG.correspondent.name,
    requiredDocuments: SCHOOL_CONFIG.admissions.requiredDocuments,
    template: SCHOOL_CONFIG.admissions.applicationFormTemplate
  });

  assert.ok(appFormPdf.startsWith('%PDF-1.4'));
  assert.ok(appFormPdf.includes('SRT UNIVERSAL MATRICULATION HIGHER SECONDARY SCHOOL'));
  assert.ok(appFormPdf.includes('33101601003'));
  assert.ok(appFormPdf.includes('1. Student Full Name'));
  assert.ok(appFormPdf.endsWith('%%EOF'));

  const prospectusPdf = generateSchoolProspectusPdf({
    schoolName: SCHOOL_CONFIG.name,
    officialRegisteredName: SCHOOL_CONFIG.officialRegisteredName,
    academicYear: SCHOOL_CONFIG.academicYear,
    udiseCode: SCHOOL_CONFIG.udiseCode,
    establishedYear: SCHOOL_CONFIG.establishedYear,
    schoolType: SCHOOL_CONFIG.schoolType,
    studentTeacherRatio: SCHOOL_CONFIG.studentTeacherRatio,
    boardAndMedium: SCHOOL_CONFIG.boardAndMedium,
    classesOffered: SCHOOL_CONFIG.classesOffered,
    address: `${SCHOOL_CONFIG.contact.addressLine1}, ${SCHOOL_CONFIG.contact.addressLine2}`,
    phone: SCHOOL_CONFIG.contact.phonePrimary,
    email: SCHOOL_CONFIG.contact.emailAdmissions,
    workingHours: SCHOOL_CONFIG.contact.workingHours,
    correspondentName: SCHOOL_CONFIG.correspondent.name,
    feeHighlights: SCHOOL_CONFIG.admissions.feeHighlights
  });

  assert.ok(prospectusPdf.startsWith('%PDF-1.4'));
  assert.ok(prospectusPdf.includes('33101601003'));
  assert.ok(prospectusPdf.includes('Atal Tinkering Lab'));
  assert.ok(prospectusPdf.endsWith('%%EOF'));
});

test('getNextAdmissionNumber starts at AD101 and auto-orders sequentially', () => {
  assert.equal(getNextAdmissionNumber([]), 'AD101');
  assert.equal(getNextAdmissionNumber(['AD101']), 'AD102');
  assert.equal(getNextAdmissionNumber(['AD101', 'AD105', 'AD103']), 'AD106');
});

test('validateStudentAdmissionApplication validates all fields, @gmail.com rule, and confirmation checkbox', () => {
  const invalidApp = validateStudentAdmissionApplication({
    studentName: '',
    rollNumber: '',
    admissionNumber: 'AD101',
    batch: '2026-2027',
    gender: 'Male',
    dateOfBirth: '',
    classAndSection: '',
    residenceType: 'Dayscholar',
    parentName: '',
    parentPhone: '123',
    parentDateOfBirth: '',
    address: '',
    userId: 'ab',
    password: '12',
    googleMailId: 'parent@yahoo.com',
    confirmed: false
  });

  assert.equal(invalidApp.valid, false);
  assert.ok(invalidApp.errors.studentName);
  assert.ok(invalidApp.errors.rollNumber);
  assert.ok(invalidApp.errors.dateOfBirth);
  assert.ok(invalidApp.errors.classAndSection);
  assert.ok(invalidApp.errors.parentName);
  assert.ok(invalidApp.errors.parentPhone);
  assert.ok(invalidApp.errors.userId);
  assert.ok(invalidApp.errors.password);
  assert.match(invalidApp.errors.googleMailId || '', /@gmail\.com/);
  assert.ok(invalidApp.errors.confirmed);

  const validApp = validateStudentAdmissionApplication({
    studentName: 'Kavin Pranav',
    rollNumber: '101',
    admissionNumber: 'AD101',
    batch: '2026-2027',
    gender: 'Male',
    dateOfBirth: '2014-05-12',
    classAndSection: 'Class VI - Section A (CBSE)',
    residenceType: 'Dayscholar',
    parentName: 'Rajan K',
    parentPhone: '9840172500',
    parentDateOfBirth: '1984-08-20',
    address: 'Sathyamangalam Road, Mettupalayam',
    userId: 'parent@school.com',
    password: 'password123',
    googleMailId: 'rajan.parent@gmail.com',
    confirmed: true
  });

  assert.equal(validApp.valid, true);
  assert.equal(Object.keys(validApp.errors).length, 0);
});

test('approveAdmissionRecord, rejectAdmissionRecord, deleteHistoryRecord, and deleteAllHistoryRecords work accurately', () => {
  const rec1: AdmissionApplicationRecord = {
    id: 'adm-1',
    referenceId: 'SRT-26-CLA-KP2601',
    studentName: 'Kavin Pranav',
    rollNumber: '101',
    admissionNumber: 'AD101',
    batch: '2026-2027',
    gender: 'Male',
    dateOfBirth: '2014-05-12',
    classAndSection: 'Class VI - Section A (CBSE)',
    residenceType: 'Dayscholar',
    parentName: 'Rajan K',
    parentPhone: '9840172500',
    parentDateOfBirth: '1984-08-20',
    address: 'Mettupalayam',
    userId: 'rajan@school.com',
    password: 'secret123',
    googleMailId: 'rajan@gmail.com',
    confirmed: true,
    status: 'Pending',
    submittedAt: '02 Dec 2026'
  };

  const rec2: AdmissionApplicationRecord = {
    ...rec1,
    id: 'adm-2',
    admissionNumber: 'AD102',
    studentName: 'Diya Senthil',
    rollNumber: '102'
  };

  // Approve rec1
  const afterApprove = approveAdmissionRecord([rec1, rec2], [], 'adm-1', '02 Dec 2026, 10:00 AM');
  assert.equal(afterApprove.pending.length, 1);
  assert.equal(afterApprove.approved.length, 1);
  assert.equal(afterApprove.approved[0].status, 'Approved');
  assert.equal(afterApprove.approved[0].admissionNumber, 'AD101');

  // Reject rec2
  const afterReject = rejectAdmissionRecord(
    afterApprove.pending,
    [],
    'adm-2',
    '02 Dec 2026, 10:05 AM'
  );
  assert.equal(afterReject.pending.length, 0);
  assert.equal(afterReject.rejected.length, 1);
  assert.equal(afterReject.rejected[0].status, 'Rejected');
  assert.equal(afterReject.rejected[0].admissionNumber, 'AD102');

  // Individual delete
  const afterSingleDelete = deleteHistoryRecord(afterApprove.approved, 'adm-1');
  assert.equal(afterSingleDelete.length, 0);

  // Delete all
  const afterDeleteAll = deleteAllHistoryRecords();
  assert.equal(afterDeleteAll.length, 0);
});

test('generateAdmissionsCsvContent, generateAdmissionsExcelContent, and generateAdmissionsPdfContent format export files properly', () => {
  const sampleRecord: AdmissionApplicationRecord = {
    id: 'adm-101',
    referenceId: 'SRT-26-CLA-KP2601',
    studentName: 'Kavin Pranav',
    rollNumber: '101',
    admissionNumber: 'AD101',
    batch: '2026-2027',
    gender: 'Male',
    dateOfBirth: '2014-05-12',
    classAndSection: 'Class VI - Section A (CBSE)',
    residenceType: 'Dayscholar',
    parentName: 'Rajan K',
    parentPhone: '9840172500',
    parentDateOfBirth: '1984-08-20',
    address: 'Mettupalayam, Tamil Nadu',
    userId: 'rajan@school.com',
    password: 'secret123',
    googleMailId: 'rajan@gmail.com',
    confirmed: true,
    status: 'Approved',
    submittedAt: '02 Dec 2026',
    reviewedAt: '02 Dec 2026'
  };

  const csv = generateAdmissionsCsvContent([sampleRecord]);
  assert.ok(csv.includes('Admission Number,Roll Number,Student Full Name'));
  assert.ok(csv.includes('AD101,101,Kavin Pranav'));
  assert.ok(csv.includes('rajan@gmail.com'));

  const excel = generateAdmissionsExcelContent([sampleRecord], 'SRT School Approval History');
  assert.ok(excel.includes('<table border="1">'));
  assert.ok(excel.includes('Kavin Pranav'));
  assert.ok(excel.includes('AD101'));

  const pdf = generateAdmissionsPdfContent([sampleRecord], 'SRT School Approval History');
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.ok(pdf.includes('Kavin Pranav'));
  assert.ok(pdf.includes('AD101'));
  assert.ok(pdf.endsWith('%%EOF'));
});

test('validateAdmissionForm rejects empty or invalid inputs and accepts valid data', () => {
  const invalidResult = validateAdmissionForm({
    studentName: 'A',
    parentName: '',
    phone: '12345',
    email: 'not-an-email',
    classApplyingFor: '',
    boardPreference: 'CBSE',
    mediumPreference: 'English',
    message: ''
  });

  assert.equal(invalidResult.valid, false);
  assert.ok(invalidResult.errors.studentName);
  assert.ok(invalidResult.errors.parentName);
  assert.ok(invalidResult.errors.phone);
  assert.ok(invalidResult.errors.email);
  assert.ok(invalidResult.errors.classApplyingFor);

  const validResult = validateAdmissionForm({
    studentName: 'Aarav Karthik',
    parentName: 'Karthik Rajan',
    phone: '9840172500',
    email: 'karthik.rajan@example.com',
    classApplyingFor: 'Class VI',
    boardPreference: 'CBSE',
    mediumPreference: 'English Medium',
    message: 'Interested in STEM Robotics and Campus Tour'
  });

  assert.equal(validResult.valid, true);
  assert.equal(Object.keys(validResult.errors).length, 0);
});

test('validateContactForm enforces name, phone, email, and minimum message length', () => {
  const shortMsg = validateContactForm({
    name: 'Meena R',
    phone: '+91 98401 72500',
    email: 'meena@example.com',
    subject: 'Bus Route Enquiry',
    message: 'Too short'
  });
  assert.equal(shortMsg.valid, false);
  assert.ok(shortMsg.errors.message);

  const validMsg = validateContactForm({
    name: 'Meena R',
    phone: '+91 98401 72500',
    email: 'meena@example.com',
    subject: 'Bus Route Enquiry',
    message: 'Could you please share the morning pickup time for Chromepet?'
  });
  assert.equal(validMsg.valid, true);
});

test('filterGalleryItems returns all items for All and filters accurately by category', () => {
  const all = filterGalleryItems(SCHOOL_CONFIG.gallery, 'All');
  assert.equal(all.length, SCHOOL_CONFIG.gallery.length);

  const achievements = filterGalleryItems(SCHOOL_CONFIG.gallery, 'Achievements');
  assert.equal(achievements.length, 2);
  assert.ok(achievements.every((item) => item.category === 'Achievements'));
});

test('getLightboxIndex wraps around accurately in both directions', () => {
  assert.equal(getLightboxIndex(0, 6, 'prev'), 5);
  assert.equal(getLightboxIndex(5, 6, 'next'), 0);
  assert.equal(getLightboxIndex(2, 6, 'next'), 3);
});

test('generateEnquiryReference produces deterministic reference string', () => {
  const ref = generateEnquiryReference('Aarav Karthik', 'Class VI', 1);
  assert.equal(ref, 'SRT-26-CLA-AK2601');
});

test('verifyAdminPassword and validatePasswordChange enforce srtschool1527 and password rules', () => {
  assert.equal(verifyAdminPassword('srtschool1527', DEFAULT_ADMIN_PASSWORD), true);
  assert.equal(verifyAdminPassword('wrongpass', DEFAULT_ADMIN_PASSWORD), false);

  const wrongOld = validatePasswordChange('wrong', 'srtschool1527', 'newpass123', 'newpass123');
  assert.equal(wrongOld.valid, false);
  assert.match(wrongOld.error || '', /Old password is incorrect/);

  const mismatch = validatePasswordChange('srtschool1527', 'srtschool1527', 'newpass123', 'different123');
  assert.equal(mismatch.valid, false);
  assert.match(mismatch.error || '', /do not match/);

  const validChange = validatePasswordChange('srtschool1527', 'srtschool1527', 'srtadmin2026', 'srtadmin2026');
  assert.equal(validChange.valid, true);
});

test('resolveGoogleMapsEmbedUrl and resolveGoogleMapsShareUrl handle live location links, Sathyamangalam daddr link, coordinates, and iframes', () => {
  const fromIframe = resolveGoogleMapsEmbedUrl('<iframe src="https://www.google.com/maps/embed?pb=12345" width="600"></iframe>');
  assert.equal(fromIframe, 'https://www.google.com/maps/embed?pb=12345');

  const fromShareLink = resolveGoogleMapsEmbedUrl('https://maps.google.com/?q=SRT+School+Chennai');
  assert.ok(fromShareLink.includes('output=embed'));
  assert.ok(fromShareLink.includes('SRT%20School%20Chennai'));

  const fromLiveCoords = resolveGoogleMapsEmbedUrl('12.9345, 80.1418');
  assert.ok(fromLiveCoords.includes('12.9345%2C80.1418'));
  assert.ok(fromLiveCoords.includes('output=embed'));

  const fromAtPinUrl = resolveGoogleMapsEmbedUrl('https://www.google.com/maps/@12.9345,80.1418,17z');
  assert.ok(fromAtPinUrl.includes('12.9345%2C80.1418'));

  const fromShortLink = resolveGoogleMapsEmbedUrl('https://maps.app.goo.gl/MKFZvMQ8UKvrshGMA');
  assert.ok(fromShortLink.includes('11.3089232%2C76.9421433'));
  assert.ok(fromShortLink.includes('SRT%20Universal%20School'));
  assert.ok(fromShortLink.includes('output=embed'));

  const fromSathyamangalamLink = resolveGoogleMapsEmbedUrl(DEFAULT_GOOGLE_MAPS_SHARE_LINK);
  assert.ok(fromSathyamangalamLink.includes('11.4952,77.2264'));
  assert.ok(fromSathyamangalamLink.includes('South+Rangasamuthram'));
  assert.ok(fromSathyamangalamLink.includes('output=embed'));

  const shareUrl = resolveGoogleMapsShareUrl('12.9345, 80.1418');
  assert.equal(shareUrl, 'https://www.google.com/maps?q=12.9345,80.1418');
});
