import type { SchoolConfigType } from '../context/schoolContextCore';

interface MasterTokens {
  shortName: string;
  registeredName: string;
  establishedYear: string;
  udiseCode: string;
  academicYear: string;
  boardAndMedium: string;
  classesOffered: string;
  schoolType: string;
  ratio: string;
  studentTeacherRatio: string;
  studentsDisplay: string;
  teachersDisplay: string;
  yearsDisplay: string;
  resultsDisplay: string;
  phonePrimary: string;
  phoneAdmissions: string;
  emailGeneral: string;
  emailAdmissions: string;
  addressLine1: string;
  addressLine2: string;
  workingHours: string;
}

const REGEX_RATIO = /\b\d+\s*:\s*1\b/i;
const REGEX_STUDENT_COUNT =
  /(?:[~≈]\s*|around\s+|approx\.?\s*)?\b(?:\d{1,3}(?:,\d{3})+|[1-9]\d{2,})\+?(?=\s+(?:[Ee]nrolled\s+)?[Ss]tudents\b)/g;
const REGEX_TEACHER_COUNT =
  /\b\d[\d,]*\+?(?=\s+(?:[Qq]ualified(?:\s+and\s+dedicated)?\s+)?(?:[Tt]eachers|[Ee]ducators)\b)/g;
const REGEX_YEARS_COUNT = /\b\d[\d,]*\+?(?=\s+[Yy]ears\s+of\b)/g;
const REGEX_UDISE = /(\bUDISE(?:\s+Code)?\s*[:#-]?\s*)[0-9]{6,}/gi;
const REGEX_EST_YEAR = /(\b(?:Est\.?|Established(?:\s+in)?|Since)\s+)(19|20)\d{2}\b/gi;
const REGEX_DAY_TIMING =
  /\b(?:Mon(?:day)?\s*[–-]\s*Sat(?:urday)?[^.\n|)]*(?:AM|PM|Sundays?\))?)/gi;

function formatStatNumber(
  value: number | undefined,
  suffix: string | undefined,
  fallback: string
): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return `${value.toLocaleString('en-IN')}${suffix || ''}`;
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceExactLiteral(text: string, prevVal: string, nextVal: string): string {
  const from = (prevVal || '').trim();
  const to = (nextVal || '').trim();
  // Guard short strings (< 4 chars) so intermediate typing never corrupts unrelated text
  if (from.length < 4 || to.length < 4 || from === to || !text.includes(from)) {
    return text;
  }
  return text.replace(new RegExp(escapeRegExp(from), 'g'), to);
}

function extractRatioToken(text: string | undefined, fallback = '25:1'): string {
  const match = (text || '').match(/\b\d+\s*:\s*\d+\b/);
  return match ? match[0].replace(/\s+/g, '') : fallback;
}

function buildMasterTokens(cfg: SchoolConfigType): MasterTokens {
  const stats = cfg.statistics || [];
  const studentsStat = stats.find((s) => s.id === 'students');
  const teachersStat = stats.find((s) => s.id === 'teachers');
  const yearsStat = stats.find((s) => s.id === 'years');
  const resultsStat = stats.find((s) => s.id === 'results');

  return {
    shortName: (cfg.name || 'SRT Universal School').trim(),
    registeredName: (
      cfg.officialRegisteredName || 'SRT Universal Matriculation Higher Secondary School'
    ).trim(),
    establishedYear: (cfg.establishedYear || '1999').trim(),
    udiseCode: (cfg.udiseCode || '33101601003').trim(),
    academicYear: (cfg.academicYear || '2026–2027').trim(),
    boardAndMedium: (
      cfg.boardAndMedium || 'Tamil Nadu State Board (Matriculation) · English Medium'
    ).trim(),
    classesOffered: (
      cfg.classesOffered || 'Nursery / Pre-KG up to Class 12 (Higher Secondary)'
    ).trim(),
    schoolType: (
      cfg.schoolType || 'Co-educational, Private Unaided (Day-cum-Residential School)'
    ).trim(),
    ratio: extractRatioToken(cfg.studentTeacherRatio, '25:1'),
    studentTeacherRatio: (cfg.studentTeacherRatio || '').trim(),
    studentsDisplay: formatStatNumber(studentsStat?.value, studentsStat?.suffix, '577+'),
    teachersDisplay: formatStatNumber(teachersStat?.value, teachersStat?.suffix, '22+'),
    yearsDisplay: formatStatNumber(yearsStat?.value, yearsStat?.suffix, '27+'),
    resultsDisplay: formatStatNumber(resultsStat?.value, resultsStat?.suffix, '100%'),
    phonePrimary: (cfg.contact?.phonePrimary || '+91 94433 23000').trim(),
    phoneAdmissions: (cfg.contact?.phoneAdmissions || '+91 94433 23000').trim(),
    emailGeneral: (cfg.contact?.emailGeneral || 'info@srtuniversalschool.edu.in').trim(),
    emailAdmissions: (
      cfg.contact?.emailAdmissions || 'admissions@srtuniversalschool.edu.in'
    ).trim(),
    addressLine1: (cfg.contact?.addressLine1 || '').trim(),
    addressLine2: (cfg.contact?.addressLine2 || '').trim(),
    workingHours: (
      cfg.contact?.workingHours || 'Monday – Saturday, 8:30 AM – 5:00 PM (Closed on Sundays)'
    ).trim()
  };
}

function reconcileRatioText(text: string, master: MasterTokens): string {
  if (!text) return text;
  let out = text;
  if (REGEX_RATIO.test(out)) {
    out = out.replace(/\b\d+\s*:\s*1\b/gi, master.ratio);
  }
  out = out.replace(REGEX_STUDENT_COUNT, master.studentsDisplay);
  out = out.replace(REGEX_TEACHER_COUNT, master.teachersDisplay);
  out = out.replace(REGEX_YEARS_COUNT, master.yearsDisplay);
  if (/^\d{6,}$/.test(master.udiseCode)) {
    out = out.replace(REGEX_UDISE, `$1${master.udiseCode}`);
  }
  if (/^(19|20)\d{2}$/.test(master.establishedYear)) {
    out = out.replace(REGEX_EST_YEAR, `$1${master.establishedYear}`);
  }
  return out;
}

function applyLiteralDiff(
  text: string,
  replacements: Array<{ from: string; to: string }>
): string {
  let out = text;
  for (const { from, to } of replacements) {
    out = replaceExactLiteral(out, from, to);
  }
  return out;
}

function collectMasterDiffs(
  prev: SchoolConfigType,
  next: SchoolConfigType
): Array<{ from: string; to: string }> {
  const pairs: Array<[string | undefined, string | undefined]> = [
    [prev.officialRegisteredName, next.officialRegisteredName],
    [prev.name, next.name],
    [prev.academicYear, next.academicYear],
    [prev.establishedYear, next.establishedYear],
    [prev.udiseCode, next.udiseCode],
    [prev.boardAndMedium, next.boardAndMedium],
    [prev.classesOffered, next.classesOffered],
    [prev.schoolType, next.schoolType],
    [prev.contact?.phoneAdmissions, next.contact?.phoneAdmissions],
    [prev.contact?.phonePrimary, next.contact?.phonePrimary],
    [prev.contact?.emailAdmissions, next.contact?.emailAdmissions],
    [prev.contact?.emailGeneral, next.contact?.emailGeneral],
    [prev.contact?.addressLine1, next.contact?.addressLine1],
    [prev.contact?.addressLine2, next.contact?.addressLine2],
    [prev.contact?.workingHours, next.contact?.workingHours]
  ];

  // Replace longer strings first so short brand name edits don't corrupt full registered name
  return pairs
    .filter(
      ([from, to]) =>
        Boolean(from && to && from.trim().length >= 4 && to.trim().length >= 4 && from.trim() !== to.trim())
    )
    .map(([from, to]) => ({ from: from!.trim(), to: to!.trim() }))
    .sort((a, b) => b.from.length - a.from.length);
}

/**
 * Reconciles canonical metrics, counts, ratios, timings, board/medium, grades, and UDISE/years
 * across all related sections of the website config, and propagates changed Master strings when `prev` is supplied.
 */
export function syncConfigFromMaster(
  rawNext: SchoolConfigType,
  prev?: SchoolConfigType
): SchoolConfigType {
  let working: SchoolConfigType = {
    ...rawNext,
    statistics: [...(rawNext.statistics || [])]
  };

  if (prev && prev.studentTeacherRatio !== rawNext.studentTeacherRatio) {
    const stuMatch = rawNext.studentTeacherRatio.match(
      /(?:[~≈]\s*)?([\d,]+)\s*\+?\s+[Ss]tudents?\b/
    );
    const tchMatch = rawNext.studentTeacherRatio.match(
      /([\d,]+)\s*\+?\s+(?:[Qq]ualified\s+)?(?:[Tt]eachers?|[Ee]ducators?)\b/
    );
    const stuNum = stuMatch ? Number.parseInt(stuMatch[1].replace(/,/g, ''), 10) : NaN;
    const tchNum = tchMatch ? Number.parseInt(tchMatch[1].replace(/,/g, ''), 10) : NaN;
    working = {
      ...working,
      statistics: working.statistics.map((stat) => {
        if (stat.id === 'students' && Number.isFinite(stuNum) && stuNum > 0) {
          return { ...stat, value: stuNum };
        }
        if (stat.id === 'teachers' && Number.isFinite(tchNum) && tchNum > 0) {
          return { ...stat, value: tchNum };
        }
        return stat;
      })
    };
  }

  const diffs = prev ? collectMasterDiffs(prev, working) : [];
  const master = buildMasterTokens(working);

  const transformText = (text: string): string => {
    const afterDiff = diffs.length > 0 ? applyLiteralDiff(text, diffs) : text;
    return reconcileRatioText(afterDiff, master);
  };

  const nextRatioLine = reconcileRatioText(
    applyLiteralDiff(working.studentTeacherRatio || '', diffs),
    master
  );
  const updatedMaster: MasterTokens = {
    ...master,
    studentTeacherRatio: nextRatioLine
  };

  const nextAffiliationCode = reconcileRatioText(
    applyLiteralDiff(working.affiliationCode || '', diffs),
    updatedMaster
  );

  const nextStatistics = working.statistics.map((stat) => {
    if (stat.id === 'students') {
      return {
        ...stat,
        detail: /^From\s+/i.test(stat.detail)
          ? `From ${updatedMaster.classesOffered}`
          : transformText(stat.detail)
      };
    }
    if (stat.id === 'teachers') {
      return {
        ...stat,
        detail: /student[–-]teacher\s+ratio/i.test(stat.detail)
          ? `Approximately ${updatedMaster.ratio} student–teacher ratio (UDISE: ${updatedMaster.udiseCode})`
          : transformText(stat.detail)
      };
    }
    if (stat.id === 'results') {
      return {
        ...stat,
        detail: /State Board|Matriculation|CBSE|Medium/i.test(stat.detail)
          ? updatedMaster.boardAndMedium
          : transformText(stat.detail)
      };
    }
    return {
      ...stat,
      detail: transformText(stat.detail)
    };
  });

  const nextAbout = {
    ...working.about,
    historyTitle: transformText(working.about.historyTitle),
    historyText: transformText(working.about.historyText),
    vision: transformText(working.about.vision),
    mission: (working.about.mission || []).map(transformText),
    keyHighlights: (working.about.keyHighlights || []).map((hl) => {
      const lower = hl.label.toLowerCase();
      if (lower.includes('udise')) {
        return { ...hl, value: updatedMaster.udiseCode };
      }
      if (lower.includes('board') || lower.includes('medium')) {
        return { ...hl, value: updatedMaster.boardAndMedium };
      }
      if (lower.includes('classes') || lower.includes('grades')) {
        return { ...hl, value: updatedMaster.classesOffered };
      }
      return { ...hl, value: transformText(hl.value) };
    })
  };

  const nextAdditionalDetails = (working.additionalDetails || []).map((det) => {
    const lbl = det.label.toLowerCase();
    if (lbl.includes('official') && lbl.includes('name')) {
      return { ...det, value: updatedMaster.registeredName };
    }
    if (lbl.includes('udise')) {
      return { ...det, value: updatedMaster.udiseCode };
    }
    if (lbl.includes('board') || lbl.includes('curriculum')) {
      return { ...det, value: updatedMaster.boardAndMedium };
    }
    if (lbl.includes('grades') || lbl.includes('classes offered')) {
      return { ...det, value: updatedMaster.classesOffered };
    }
    if (lbl.includes('school type')) {
      return { ...det, value: updatedMaster.schoolType };
    }
    if (lbl.includes('ratio')) {
      return { ...det, value: updatedMaster.studentTeacherRatio };
    }
    return { ...det, value: transformText(det.value) };
  });

  const workingHoursChanged =
    !prev || prev.contact?.workingHours !== updatedMaster.workingHours;
  const masterRatioOrClassesChanged =
    !prev ||
    prev.studentTeacherRatio !== working.studentTeacherRatio ||
    prev.classesOffered !== working.classesOffered ||
    prev.boardAndMedium !== working.boardAndMedium ||
    prev.statistics !== working.statistics;

  const nextFacilitiesTabs = (working.facilitiesTabs || []).map((tab) => {
    const nextHighlights = (tab.highlights || []).map((hl) => {
      if (tab.id === 'classes' && /instruction across|State Board|Matriculation|CBSE/i.test(hl)) {
        return `${updatedMaster.boardAndMedium} (${updatedMaster.classesOffered})`;
      }
      return transformText(hl);
    });

    let nextTimings = transformText(tab.timings);
    if (workingHoursChanged) {
      if (tab.id === 'classes' || tab.id === 'labs') {
        nextTimings = updatedMaster.workingHours;
      } else if (tab.id === 'transport') {
        nextTimings = `Office Hours: ${updatedMaster.workingHours}`;
      } else if (tab.id === 'library' && /Office Hours:/i.test(tab.timings)) {
        nextTimings = `24/7 Residential Care · Office Hours: ${updatedMaster.workingHours}`;
      } else {
        nextTimings = nextTimings.replace(REGEX_DAY_TIMING, updatedMaster.workingHours);
      }
    }

    let nextCapacity = transformText(tab.capacity);
    let nextSubtitle = transformText(tab.subtitle);
    if (tab.id === 'classes' && masterRatioOrClassesChanged) {
      if (/Pre-KG|Class\s*12|Matriculation|Medium/i.test(tab.subtitle)) {
        nextSubtitle = `${updatedMaster.classesOffered} · ${updatedMaster.boardAndMedium}`;
      }
      if (/Student[–-]Teacher\s+Ratio/i.test(tab.capacity)) {
        nextCapacity = `Approx. ${updatedMaster.ratio} Student–Teacher Ratio (${updatedMaster.studentsDisplay} Students & ${updatedMaster.teachersDisplay} Teachers)`;
      }
    }

    return {
      ...tab,
      title: transformText(tab.title),
      subtitle: nextSubtitle,
      description: transformText(tab.description),
      highlights: nextHighlights,
      timings: nextTimings,
      capacity: nextCapacity
    };
  });

  const nextHeroSlides = (working.heroSlides || []).map((slide) => ({
    ...slide,
    subtitle: transformText(slide.subtitle),
    title: transformText(slide.title),
    description: transformText(slide.description),
    highlightMetric: transformText(slide.highlightMetric)
  }));

  const nextWhyChooseUs = (working.whyChooseUs || []).map((item) => ({
    ...item,
    title: transformText(item.title),
    description: transformText(item.description),
    metric: transformText(item.metric)
  }));

  const nextAdmissions = {
    ...working.admissions,
    closedMessage: transformText(working.admissions.closedMessage),
    feeHighlights: transformText(working.admissions.feeHighlights),
    steps: (working.admissions.steps || []).map((s) => ({
      ...s,
      title: transformText(s.title),
      timeline:
        s.step === 'Step 02' && workingHoursChanged && /Mon.*Sat|AM.*PM/i.test(s.timeline)
          ? updatedMaster.workingHours
          : transformText(s.timeline),
      description: transformText(s.description)
    })),
    eligibility: (working.admissions.eligibility || []).map((row, idx) => ({
      ...row,
      ageCriteria: transformText(row.ageCriteria),
      medium: idx < 3 ? updatedMaster.boardAndMedium : transformText(row.medium)
    })),
    applicationFormTemplate: {
      ...working.admissions.applicationFormTemplate,
      formTitle:
        prev?.officialRegisteredName &&
        working.admissions.applicationFormTemplate.formTitle.toUpperCase() ===
          prev.officialRegisteredName.toUpperCase()
          ? updatedMaster.registeredName.toUpperCase()
          : transformText(working.admissions.applicationFormTemplate.formTitle),
      declarationText: transformText(working.admissions.applicationFormTemplate.declarationText)
    }
  };

  return {
    ...working,
    studentTeacherRatio: updatedMaster.studentTeacherRatio,
    affiliationCode: nextAffiliationCode,
    announcementsTicker: (working.announcementsTicker || []).map(transformText),
    statistics: nextStatistics,
    about: nextAbout,
    additionalDetails: nextAdditionalDetails,
    facilitiesTabs: nextFacilitiesTabs,
    heroSlides: nextHeroSlides,
    whyChooseUs: nextWhyChooseUs,
    admissions: nextAdmissions,
    awards: (working.awards || []).map((a) => ({
      ...a,
      description: transformText(a.description)
    })),
    testimonials: (working.testimonials || []).map((t) => ({
      ...t,
      quote: transformText(t.quote)
    })),
    notices: (working.notices || []).map((n) => ({
      ...n,
      title: transformText(n.title),
      summary: transformText(n.summary),
      fullText: transformText(n.fullText)
    })),
    advertisements: (working.advertisements || []).map((ad) => ({
      ...ad,
      badgeText: transformText(ad.badgeText),
      title: transformText(ad.title),
      subtitle: transformText(ad.subtitle),
      description: transformText(ad.description),
      highlightText: transformText(ad.highlightText)
    })),
    campusOverviewVideos: (working.campusOverviewVideos || []).map((v) => ({
      ...v,
      title: transformText(v.title),
      subtitle: transformText(v.subtitle)
    }))
  };
}
