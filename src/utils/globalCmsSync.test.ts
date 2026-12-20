import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHOOL_CONFIG } from '../data/schoolData';
import { syncConfigFromMaster } from './globalCmsSync';

test('syncConfigFromMaster reconciles stale 577 students across Facilities, About, Hero & WhyChoose when statistics updated to 1000+', () => {
  const base = structuredClone(SCHOOL_CONFIG);
  base.statistics = base.statistics.map((s) =>
    s.id === 'students' ? { ...s, value: 1000, suffix: '+' } : s
  );

  const synced = syncConfigFromMaster(base);
  const classroomTab = synced.facilitiesTabs.find((t) => t.id === 'classes')!;

  assert.match(synced.studentTeacherRatio, /1,000\+\s+students/i);
  assert.match(classroomTab.highlights.join(' | '), /1,000\+\s+students/i);
  assert.match(classroomTab.capacity, /1,000\+\s+Students/i);
  assert.match(classroomTab.timings, /Monday – Saturday, 8:30 AM – 5:00 PM/);
  assert.match(synced.heroSlides[1].highlightMetric, /1,000\+\s+Students/i);
  assert.match(synced.whyChooseUs[0].description, /1,000\+\s+students/i);
  assert.doesNotMatch(classroomTab.highlights.join(' | '), /577/);
  assert.doesNotMatch(synced.studentTeacherRatio, /577/);
  // Must preserve "Class 12 students" and "8:30 AM" timestamps untouched by ratio/count rules
  assert.ok(synced.upcomingEvents[2].description.includes('Class 12 students'));
});

test('syncConfigFromMaster propagates changed workingHours, ratio, UDISE, board, and name across derived sections', () => {
  const prev = structuredClone(SCHOOL_CONFIG);
  const edited = structuredClone(SCHOOL_CONFIG);
  edited.name = 'SRT Global Academy';
  edited.udiseCode = '33101609999';
  edited.studentTeacherRatio = 'Approximately 20:1 (~1,200 students supported by 30 qualified teachers)';
  edited.boardAndMedium = 'CBSE New Delhi · English Medium';
  edited.classesOffered = 'Pre-KG to Class XII';
  edited.contact = {
    ...edited.contact,
    workingHours: 'Monday – Friday, 9:00 AM – 4:00 PM',
    phoneAdmissions: '+91 98765 43210'
  };

  const synced = syncConfigFromMaster(edited, prev);
  const classroomTab = synced.facilitiesTabs.find((t) => t.id === 'classes')!;
  const studentsStat = synced.statistics.find((s) => s.id === 'students')!;
  const teachersStat = synced.statistics.find((s) => s.id === 'teachers')!;

  assert.equal(studentsStat.value, 1200);
  assert.equal(teachersStat.value, 30);
  assert.equal(classroomTab.timings, 'Monday – Friday, 9:00 AM – 4:00 PM');
  assert.match(classroomTab.description, /SRT Global Academy/);
  assert.match(classroomTab.description, /20:1/);
  assert.match(classroomTab.highlights.join(' | '), /CBSE New Delhi/);
  assert.match(classroomTab.capacity, /20:1/);
  assert.match(synced.notices[0].fullText, /\+91 98765 43210/);
  assert.equal(
    synced.about.keyHighlights.find((k) => k.label === 'UDISE Code')?.value,
    '33101609999'
  );
  assert.ok(synced.additionalDetails.some((d) => d.label === 'UDISE Code' && d.value === '33101609999'));
});
