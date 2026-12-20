import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  SCHOOL_CONFIG,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_SCHOOL_LOGO,
  type HeroSlide
} from '../data/schoolData';
import { resolveHeroVisualSettings } from '../utils/heroSettings';
import { syncConfigFromMaster } from '../utils/globalCmsSync';
import {
  SchoolContext,
  type SchoolConfigType,
  type SubmittedEnquiryRecord,
  type SchoolContextValue
} from './schoolContextCore';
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
import { supabase, isSupabaseConfigured, SCHOOL_ASSETS_BUCKET } from '../lib/supabase';

function normalizeAssetPath(url: string | undefined): string {
  if (!url) return '';
  return url.replace(/^\/src\/assets\/images\//, '/assets/images/');
}

function normalizeHeroSlide(slide: Partial<HeroSlide>, fallback?: HeroSlide): HeroSlide {
  const resolved = resolveHeroVisualSettings({
    ...(fallback || {}),
    ...slide,
    image: normalizeAssetPath(slide.image !== undefined ? slide.image : slide.image_url),
    image_url: normalizeAssetPath(slide.image_url !== undefined ? slide.image_url : slide.image)
  });

  return {
    id: slide.id || fallback?.id || `slide-${Date.now()}`,
    image: resolved.imageUrl,
    image_url: resolved.imageUrl,
    fit_mode: resolved.fitMode,
    object_position: resolved.objectPosition,
    bg_color: resolved.bgColor,
    blurred_fill: resolved.blurredFill,
    overlay_opacity: resolved.overlayOpacity,
    subtitle: slide.subtitle ?? fallback?.subtitle ?? '',
    title: slide.title ?? fallback?.title ?? '',
    description: slide.description ?? fallback?.description ?? '',
    highlightMetric: slide.highlightMetric ?? fallback?.highlightMetric ?? ''
  };
}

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

  const mergedCorrespondent = {
    ...SCHOOL_CONFIG.correspondent,
    ...(parsed.correspondent || {}),
    photo: normalizeAssetPath(parsed.correspondent?.photo || SCHOOL_CONFIG.correspondent.photo)
  };

  const resultConfig: SchoolConfigType = {
    ...SCHOOL_CONFIG,
    ...parsed,
    name: parsed.name?.trim() || SCHOOL_CONFIG.name,
    officialRegisteredName:
      parsed.officialRegisteredName?.trim() || SCHOOL_CONFIG.officialRegisteredName,
    establishedYear: parsed.establishedYear?.trim() || SCHOOL_CONFIG.establishedYear,
    udiseCode: parsed.udiseCode?.trim() || SCHOOL_CONFIG.udiseCode,
    academicYear: parsed.academicYear?.trim() || SCHOOL_CONFIG.academicYear,
    logo: parsed.logo || DEFAULT_SCHOOL_LOGO,
    permissions: {
      ...SCHOOL_CONFIG.permissions,
      ...(parsed.permissions || {})
    },
    buttonLabels: {
      ...SCHOOL_CONFIG.buttonLabels,
      ...(parsed.buttonLabels || {})
    },
    announcementBanner: {
      ...SCHOOL_CONFIG.announcementBanner,
      ...(parsed.announcementBanner || {})
    },
    globalCms: {
      navLabels: {
        ...SCHOOL_CONFIG.globalCms.navLabels,
        ...(parsed.globalCms?.navLabels || {})
      },
      sectionCopy: {
        ...SCHOOL_CONFIG.globalCms.sectionCopy,
        ...(parsed.globalCms?.sectionCopy || {})
      },
      seo: {
        ...SCHOOL_CONFIG.globalCms.seo!,
        ...(parsed.globalCms?.seo || {})
      }
    },
    correspondent: mergedCorrespondent,
    contact: mergedContact,
    socials: {
      ...SCHOOL_CONFIG.socials,
      ...(parsed.socials || {})
    },
    admissions: mergedAdmissions,
    heroSlides: Array.isArray(parsed.heroSlides)
      ? parsed.heroSlides.map((s, idx) =>
          normalizeHeroSlide(s, SCHOOL_CONFIG.heroSlides[idx] || SCHOOL_CONFIG.heroSlides[0])
        )
      : SCHOOL_CONFIG.heroSlides.map((s) => normalizeHeroSlide(s, s)),
    facilitiesTabs: Array.isArray(parsed.facilitiesTabs)
      ? parsed.facilitiesTabs.map((t) => ({ ...t, image: normalizeAssetPath(t.image) }))
      : SCHOOL_CONFIG.facilitiesTabs,
    gallery: Array.isArray(parsed.gallery)
      ? parsed.gallery.map((g) => ({ ...g, image: normalizeAssetPath(g.image) }))
      : SCHOOL_CONFIG.gallery,
    toppers: Array.isArray(parsed.toppers)
      ? parsed.toppers.map((t) => ({ ...t, photo: normalizeAssetPath(t.photo) }))
      : SCHOOL_CONFIG.toppers,
    socialFeed: Array.isArray(parsed.socialFeed)
      ? parsed.socialFeed.map((s, idx) => ({
          ...s,
          image:
            normalizeAssetPath(s.image) ||
            SCHOOL_CONFIG.socialFeed[idx]?.image ||
            '/assets/images/hero_campus_main_1794568487684.jpg'
        }))
      : SCHOOL_CONFIG.socialFeed,
    notices: Array.isArray(parsed.notices) ? parsed.notices : SCHOOL_CONFIG.notices,
    upcomingEvents: Array.isArray(parsed.upcomingEvents)
      ? parsed.upcomingEvents
      : SCHOOL_CONFIG.upcomingEvents,
    testimonials: Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : SCHOOL_CONFIG.testimonials,
    advertisements: Array.isArray(parsed.advertisements)
      ? parsed.advertisements.map((a) => ({ ...a, image: normalizeAssetPath(a.image) }))
      : SCHOOL_CONFIG.advertisements,
    additionalDetails: Array.isArray(parsed.additionalDetails)
      ? parsed.additionalDetails
      : SCHOOL_CONFIG.additionalDetails,
    alumniDoctors: Array.isArray(parsed.alumniDoctors)
      ? parsed.alumniDoctors.map((d) => ({ ...d, photo: normalizeAssetPath(d.photo) }))
      : SCHOOL_CONFIG.alumniDoctors,
    alumniEngineers: Array.isArray(parsed.alumniEngineers)
      ? parsed.alumniEngineers.map((e) => ({ ...e, photo: normalizeAssetPath(e.photo) }))
      : SCHOOL_CONFIG.alumniEngineers,
    recentTopperYears: Array.isArray(parsed.recentTopperYears) && parsed.recentTopperYears.length > 0
      ? parsed.recentTopperYears
      : SCHOOL_CONFIG.recentTopperYears,
    recentToppers: Array.isArray(parsed.recentToppers)
      ? parsed.recentToppers.map((t) => ({ ...t, photo: normalizeAssetPath(t.photo) }))
      : SCHOOL_CONFIG.recentToppers,
    campusOverviewVideos: Array.isArray(parsed.campusOverviewVideos)
      ? parsed.campusOverviewVideos.map((v) => ({ ...v, videoUrl: normalizeAssetPath(v.videoUrl) }))
      : SCHOOL_CONFIG.campusOverviewVideos,
    latestEventVideos: Array.isArray(parsed.latestEventVideos)
      ? parsed.latestEventVideos
      : SCHOOL_CONFIG.latestEventVideos,
    eventGalleries: Array.isArray(parsed.eventGalleries)
      ? parsed.eventGalleries.map((album) => ({
          ...album,
          photos: Array.isArray(album.photos)
            ? album.photos.map((p) => ({ ...p, url: normalizeAssetPath(p.url) }))
            : []
        }))
      : SCHOOL_CONFIG.eventGalleries
  };

  return syncConfigFromMaster(resultConfig);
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
  const [config, setConfig] = useState<SchoolConfigType>(() => syncConfigFromMaster(SCHOOL_CONFIG));
  const configRef = useRef<SchoolConfigType>(config);
  const lastSavedConfigRef = useRef<SchoolConfigType>(config);
  const lastLocalMutationAtRef = useRef<number>(0);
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

  // Sync admin-controlled website theme (Light / Dark) to document root & cache for zero-flash load
  useEffect(() => {
    const root = document.documentElement;
    if (config.permissions.siteTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('srt_site_theme', config.permissions.siteTheme);
    } catch {
      // ignore
    }
  }, [config.permissions.siteTheme]);

  const fetchSchoolConfig = useCallback(async (force = false) => {
    if (!supabase) {
      setConfigLoading(false);
      return;
    }
    // Avoid overwriting in-flight local Admin edits/uploads (e.g. when OS file picker closes and triggers window focus)
    if (!force && Date.now() - lastLocalMutationAtRef.current < 5000) {
      setConfigLoading(false);
      return;
    }
    try {
      const requestStartedAt = Date.now();
      const { data, error } = await supabase
        .from('school_config')
        .select('data')
        .eq('id', 'main')
        .maybeSingle();

      if (error) {
        setSyncError(error.message);
      } else if (data?.data) {
        if (force || lastLocalMutationAtRef.current < requestStartedAt) {
          let merged = mergeSchoolConfig(data.data as Partial<SchoolConfigType>);
          const [docRes, engRes, topRes] = await Promise.all([
            supabase.from('alumni_doctors').select('*').order('display_order', { ascending: true }),
            supabase.from('alumni_engineers').select('*').order('display_order', { ascending: true }),
            supabase.from('recent_toppers').select('*').order('display_order', { ascending: true })
          ]);
          if (!docRes.error && !engRes.error && !topRes.error) {
            const alumniSyncEnabled = Boolean(merged.permissions?.useDedicatedAlumniTables);
            const hasDedicatedAlumniRows =
              (docRes.data?.length || 0) > 0 ||
              (engRes.data?.length || 0) > 0 ||
              (topRes.data?.length || 0) > 0;

            if (alumniSyncEnabled || hasDedicatedAlumniRows) {
              merged = {
                ...merged,
                alumniDoctors: Array.isArray(docRes.data)
                  ? docRes.data.map((r: Record<string, unknown>) => ({
                      id: String(r.id),
                      name: String(r.name || ''),
                      photo: normalizeAssetPath(String(r.photo || '')),
                      marks: String(r.marks || ''),
                      degreeAndCollege: String(r.degree_and_college || ''),
                      description: String(r.description || ''),
                      passingYear: String(r.passing_year || ''),
                      topPriority: Boolean(r.top_priority)
                    }))
                  : merged.alumniDoctors,
                alumniEngineers: Array.isArray(engRes.data)
                  ? engRes.data.map((r: Record<string, unknown>) => ({
                      id: String(r.id),
                      name: String(r.name || ''),
                      photo: normalizeAssetPath(String(r.photo || '')),
                      marks: String(r.marks || ''),
                      degreeAndCollege: String(r.degree_and_college || ''),
                      description: String(r.description || ''),
                      passingYear: String(r.passing_year || ''),
                      topPriority: Boolean(r.top_priority)
                    }))
                  : merged.alumniEngineers,
                recentToppers: Array.isArray(topRes.data)
                  ? topRes.data.map((r: Record<string, unknown>) => ({
                      id: String(r.id),
                      academicYear: String(r.academic_year || ''),
                      grade: String(r.grade || 'Class XII'),
                      name: String(r.name || ''),
                      photo: normalizeAssetPath(String(r.photo || '')),
                      marks: String(r.marks || ''),
                      degreeAndCollege: String(r.degree_and_college || ''),
                      description: String(r.description || '')
                    }))
                  : merged.recentToppers
              };
            }
          }
          const [cVidRes, eVidRes, galRes] = await Promise.all([
            supabase.from('campus_videos').select('*').order('display_order', { ascending: true }),
            supabase.from('latest_event_videos').select('*').order('display_order', { ascending: true }),
            supabase.from('event_galleries').select('*').order('display_order', { ascending: true })
          ]);
          if (!cVidRes.error && !eVidRes.error && !galRes.error) {
            const mediaSyncEnabled = Boolean(merged.permissions?.useDedicatedMediaTables);
            const hasDedicatedMediaRows =
              (cVidRes.data?.length || 0) > 0 ||
              (eVidRes.data?.length || 0) > 0 ||
              (galRes.data?.length || 0) > 0;

            if (mediaSyncEnabled || hasDedicatedMediaRows) {
              merged = {
                ...merged,
                campusOverviewVideos: Array.isArray(cVidRes.data)
                  ? cVidRes.data.map((r: Record<string, unknown>) => ({
                      id: String(r.id),
                      title: String(r.title || ''),
                      subtitle: String(r.subtitle || ''),
                      videoUrl: normalizeAssetPath(String(r.video_url || '')),
                      likesCount: Number(r.likes_count || 0)
                    }))
                  : merged.campusOverviewVideos,
                latestEventVideos: Array.isArray(eVidRes.data)
                  ? eVidRes.data.map((r: Record<string, unknown>) => ({
                      id: String(r.id),
                      badgeLabel: String(r.badge_label || 'LATEST CELEBRATION'),
                      title: String(r.title || ''),
                      youtubeUrl: String(r.youtube_url || ''),
                      description: String(r.description || ''),
                      eventDate: String(r.event_date || '')
                    }))
                  : merged.latestEventVideos,
                eventGalleries: Array.isArray(galRes.data)
                  ? galRes.data.map((r: Record<string, unknown>) => ({
                      id: String(r.id),
                      title: String(r.title || ''),
                      category: (String(r.category || 'Annual Day') as SchoolConfigType['eventGalleries'][number]['category']),
                      eventDate: String(r.event_date || ''),
                      description: String(r.description || ''),
                      photos: Array.isArray(r.photos)
                        ? (r.photos as { id: string; url: string; caption?: string }[]).map((p) => ({
                            id: String(p.id || `egp-${Date.now()}`),
                            url: normalizeAssetPath(p.url),
                            caption: p.caption || ''
                          }))
                        : []
                    }))
                  : merged.eventGalleries
              };
            }
          }
          configRef.current = merged;
          lastSavedConfigRef.current = merged;
          setConfig(merged);
        }
        setSyncError(null);
      } else {
        // Seed initial default school_config row if none exists in Supabase yet
        const syncedDefaults = syncConfigFromMaster(SCHOOL_CONFIG);
        await supabase.from('school_config').upsert(
          {
            id: 'main',
            data: syncedDefaults,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'id' }
        );
        configRef.current = syncedDefaults;
        lastSavedConfigRef.current = syncedDefaults;
        setConfig(syncedDefaults);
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
      // Automatically delete messages/enquiries older than 20 days in Supabase
      const twentyDaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString();
      await supabase.from('enquiries').delete().lt('created_at', twentyDaysAgo);

      const { data, error } = await supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        setSyncError(error.message);
      } else if (Array.isArray(data)) {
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

  const refreshAllFromSupabase = useCallback(async () => {
    await Promise.all([fetchSchoolConfig(true), fetchAdmissions(), fetchEnquiries()]);
  }, [fetchSchoolConfig, fetchAdmissions, fetchEnquiries]);

  // Initial load + Supabase Auth listener + Supabase Realtime live sync
  useEffect(() => {
    fetchSchoolConfig();
    fetchAdmissions();
    fetchEnquiries();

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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campus_videos' },
        () => {
          void fetchSchoolConfig();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'latest_event_videos' },
        () => {
          void fetchSchoolConfig();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_galleries' },
        () => {
          void fetchSchoolConfig();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alumni_doctors' },
        () => {
          void fetchSchoolConfig();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alumni_engineers' },
        () => {
          void fetchSchoolConfig();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'recent_toppers' },
        () => {
          void fetchSchoolConfig();
        }
      )
      .subscribe();

    // Re-fetch live config whenever the tab regains focus, becomes visible, or hash route changes
    const handleLiveRefresh = (ev?: Event) => {
      if (document.visibilityState === 'hidden') return;
      // When inside #admin and window regains focus (e.g. closing the file picker), don't clobber active edits
      if (ev?.type === 'focus' && window.location.hash === '#admin') return;
      if (ev?.type === 'visibilitychange' && window.location.hash === '#admin') return;
      void fetchSchoolConfig(ev?.type === 'hashchange');
      void fetchAdmissions();
      void fetchEnquiries();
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

  const syncRowsToSqlTables = useCallback(
    async (
      targetConfig: SchoolConfigType
    ): Promise<{ error: string | null; tablesReady: boolean }> => {
      if (!supabase) {
        return { error: 'Supabase is not configured.', tablesReady: false };
      }

      const nowIso = new Date().toISOString();
      const doctorsRows = (targetConfig.alumniDoctors || []).map((doc, idx) => ({
        id: doc.id,
        name: doc.name,
        photo: doc.photo || '',
        marks: doc.marks || '',
        degree_and_college: doc.degreeAndCollege || '',
        description: doc.description || '',
        passing_year: doc.passingYear || '',
        top_priority: Boolean(doc.topPriority),
        display_order: idx,
        updated_at: nowIso
      }));

      const engineersRows = (targetConfig.alumniEngineers || []).map((eng, idx) => ({
        id: eng.id,
        name: eng.name,
        photo: eng.photo || '',
        marks: eng.marks || '',
        degree_and_college: eng.degreeAndCollege || '',
        description: eng.description || '',
        passing_year: eng.passingYear || '',
        top_priority: Boolean(eng.topPriority),
        display_order: idx,
        updated_at: nowIso
      }));

      const topperRows = (targetConfig.recentToppers || []).map((top, idx) => ({
        id: top.id,
        academic_year: top.academicYear || '',
        grade: top.grade || 'Class XII (Higher Secondary)',
        name: top.name,
        photo: top.photo || '',
        marks: top.marks || '',
        degree_and_college: top.degreeAndCollege || '',
        description: top.description || '',
        display_order: idx,
        updated_at: nowIso
      }));

      const [docRes, engRes, topRes] = await Promise.all([
        doctorsRows.length > 0
          ? supabase.from('alumni_doctors').upsert(doctorsRows, { onConflict: 'id' })
          : supabase.from('alumni_doctors').select('id').limit(1),
        engineersRows.length > 0
          ? supabase.from('alumni_engineers').upsert(engineersRows, { onConflict: 'id' })
          : supabase.from('alumni_engineers').select('id').limit(1),
        topperRows.length > 0
          ? supabase.from('recent_toppers').upsert(topperRows, { onConflict: 'id' })
          : supabase.from('recent_toppers').select('id').limit(1)
      ]);

      const firstErr = docRes.error || engRes.error || topRes.error;
      if (firstErr) {
        return { error: firstErr.message, tablesReady: false };
      }

      // Remove stale rows that were deleted in Admin so the SQL tables stay 1:1 with UI state
      const cleanRemovedRows = async (tableName: string, keepIds: string[]) => {
        const { data: existing } = await supabase!.from(tableName).select('id');
        if (!Array.isArray(existing)) return;
        const keepSet = new Set(keepIds);
        const staleIds = existing
          .map((r) => String((r as { id: string }).id))
          .filter((id) => !keepSet.has(id));
        if (staleIds.length > 0) {
          await supabase!.from(tableName).delete().in('id', staleIds);
        }
      };

      await Promise.all([
        cleanRemovedRows('alumni_doctors', doctorsRows.map((d) => d.id)),
        cleanRemovedRows('alumni_engineers', engineersRows.map((e) => e.id)),
        cleanRemovedRows('recent_toppers', topperRows.map((t) => t.id))
      ]);

      return { error: null, tablesReady: true };
    },
    []
  );

  const syncMediaRowsToSqlTables = useCallback(
    async (
      targetConfig: SchoolConfigType
    ): Promise<{ error: string | null; tablesReady: boolean }> => {
      if (!supabase) {
        return { error: 'Supabase is not configured.', tablesReady: false };
      }

      const nowIso = new Date().toISOString();
      const campusVideoRows = (targetConfig.campusOverviewVideos || []).map((vid, idx) => ({
        id: vid.id,
        title: vid.title || '',
        subtitle: vid.subtitle || '',
        video_url: vid.videoUrl || '',
        likes_count: Number(vid.likesCount || 0),
        display_order: idx,
        updated_at: nowIso
      }));

      const eventVideoRows = (targetConfig.latestEventVideos || []).map((ev, idx) => ({
        id: ev.id,
        badge_label: ev.badgeLabel || 'LATEST CELEBRATION',
        title: ev.title || '',
        youtube_url: ev.youtubeUrl || '',
        description: ev.description || '',
        event_date: ev.eventDate || '',
        display_order: idx,
        updated_at: nowIso
      }));

      const galleryRows = (targetConfig.eventGalleries || []).map((album, idx) => ({
        id: album.id,
        title: album.title || '',
        category: album.category || 'Annual Day',
        event_date: album.eventDate || '',
        description: album.description || '',
        photos: album.photos || [],
        display_order: idx,
        updated_at: nowIso
      }));

      const [cvRes, evRes, galRes] = await Promise.all([
        campusVideoRows.length > 0
          ? supabase.from('campus_videos').upsert(campusVideoRows, { onConflict: 'id' })
          : supabase.from('campus_videos').select('id').limit(1),
        eventVideoRows.length > 0
          ? supabase.from('latest_event_videos').upsert(eventVideoRows, { onConflict: 'id' })
          : supabase.from('latest_event_videos').select('id').limit(1),
        galleryRows.length > 0
          ? supabase.from('event_galleries').upsert(galleryRows, { onConflict: 'id' })
          : supabase.from('event_galleries').select('id').limit(1)
      ]);

      const firstErr = cvRes.error || evRes.error || galRes.error;
      if (firstErr) {
        return { error: firstErr.message, tablesReady: false };
      }

      const cleanRemoved = async (tableName: string, keepIds: string[]) => {
        const { data: existing } = await supabase!.from(tableName).select('id');
        if (!Array.isArray(existing)) return;
        const keepSet = new Set(keepIds);
        const staleIds = existing
          .map((r) => String((r as { id: string }).id))
          .filter((id) => !keepSet.has(id));
        if (staleIds.length > 0) {
          await supabase!.from(tableName).delete().in('id', staleIds);
        }
      };

      await Promise.all([
        cleanRemoved('campus_videos', campusVideoRows.map((x) => x.id)),
        cleanRemoved('latest_event_videos', eventVideoRows.map((x) => x.id)),
        cleanRemoved('event_galleries', galleryRows.map((x) => x.id))
      ]);

      return { error: null, tablesReady: true };
    },
    []
  );

  const persistConfigToSupabase = useCallback(
    async (nextConfig: SchoolConfigType): Promise<{ error: string | null }> => {
      if (!supabase) {
        return { error: 'Supabase is not configured.' };
      }

      const normalizedHeroSlides = (nextConfig.heroSlides || []).map((s, idx) =>
        normalizeHeroSlide(s, SCHOOL_CONFIG.heroSlides[idx] || SCHOOL_CONFIG.heroSlides[0])
      );
      const payloadConfig: SchoolConfigType = {
        ...nextConfig,
        heroSlides: normalizedHeroSlides
      };

      const nowIso = new Date().toISOString();
      // Keep main config synced cleanly without duplicating large arrays into 6 extra school_config rows
      const { error } = await supabase.from('school_config').upsert(
        {
          id: 'main',
          data: payloadConfig,
          updated_at: nowIso
        },
        { onConflict: 'id' }
      );
      if (error) {
        setSyncError(error.message);
        return { error: error.message };
      }

      // Always keep dedicated SQL tables synced in parallel (alumni + media)
      const [sqlSync, mediaSync] = await Promise.all([
        syncRowsToSqlTables(payloadConfig),
        syncMediaRowsToSqlTables(payloadConfig)
      ]);

      const shouldEnableAlumni = sqlSync.tablesReady && !payloadConfig.permissions?.useDedicatedAlumniTables;
      const shouldEnableMedia = mediaSync.tablesReady && !payloadConfig.permissions?.useDedicatedMediaTables;

      if (shouldEnableAlumni || shouldEnableMedia) {
        const enabledConfig: SchoolConfigType = {
          ...payloadConfig,
          permissions: {
            ...payloadConfig.permissions,
            useDedicatedAlumniTables:
              shouldEnableAlumni || payloadConfig.permissions?.useDedicatedAlumniTables,
            useDedicatedMediaTables:
              shouldEnableMedia || payloadConfig.permissions?.useDedicatedMediaTables
          }
        };
        configRef.current = enabledConfig;
        setConfig(enabledConfig);
        await supabase.from('school_config').upsert(
          {
            id: 'main',
            data: enabledConfig,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'id' }
        );
      }

      if (!sqlSync.tablesReady && sqlSync.error && payloadConfig.permissions?.useDedicatedAlumniTables) {
        setSyncError(sqlSync.error);
      } else if (
        !mediaSync.tablesReady &&
        mediaSync.error &&
        payloadConfig.permissions?.useDedicatedMediaTables
      ) {
        setSyncError(mediaSync.error);
      } else {
        setSyncError(null);
      }

      return { error: null };
    },
    [syncMediaRowsToSqlTables, syncRowsToSqlTables]
  );

  const syncMediaToDedicatedTables = useCallback(
    async (nextConfig?: SchoolConfigType): Promise<{ error: string | null; tablesReady: boolean }> => {
      const target = nextConfig || configRef.current;
      const result = await syncMediaRowsToSqlTables(target);
      if (result.tablesReady && !target.permissions?.useDedicatedMediaTables) {
        const enabledConfig: SchoolConfigType = {
          ...target,
          permissions: {
            ...target.permissions,
            useDedicatedMediaTables: true
          }
        };
        configRef.current = enabledConfig;
        setConfig(enabledConfig);
        await persistConfigToSupabase(enabledConfig);
      }
      return result;
    },
    [persistConfigToSupabase, syncMediaRowsToSqlTables]
  );

  const syncAlumniToDedicatedTables = useCallback(
    async (nextConfig?: SchoolConfigType): Promise<{ error: string | null; tablesReady: boolean }> => {
      const target = nextConfig || configRef.current;
      const result = await syncRowsToSqlTables(target);
      if (result.tablesReady && !target.permissions?.useDedicatedAlumniTables) {
        const enabledConfig: SchoolConfigType = {
          ...target,
          permissions: {
            ...target.permissions,
            useDedicatedAlumniTables: true
          }
        };
        configRef.current = enabledConfig;
        setConfig(enabledConfig);
        await persistConfigToSupabase(enabledConfig);
      }
      return result;
    },
    [persistConfigToSupabase, syncRowsToSqlTables]
  );

  const saveConfig = async (nextConfig?: SchoolConfigType): Promise<{ error: string | null }> => {
    const rawTarget = nextConfig || configRef.current;
    const targetConfig = syncConfigFromMaster(rawTarget, lastSavedConfigRef.current);
    lastLocalMutationAtRef.current = Date.now();
    configRef.current = targetConfig;
    setConfig(targetConfig);
    const res = await persistConfigToSupabase(targetConfig);
    if (!res.error) {
      lastSavedConfigRef.current = targetConfig;
    }
    return res;
  };

  const updateConfig = (updater: (prev: SchoolConfigType) => SchoolConfigType) => {
    lastLocalMutationAtRef.current = Date.now();
    const next = updater(configRef.current);
    configRef.current = next;
    setConfig(next);
  };

  const toggleCampusVideoLike = useCallback(
    async (
      videoId: string,
      delta: 1 | -1
    ): Promise<{ likesCount: number; error: string | null }> => {
      const targetList = configRef.current.campusOverviewVideos || [];
      const idx = targetList.findIndex((v) => v.id === videoId);
      const localBase = idx >= 0 ? Number(targetList[idx].likesCount || 0) : 0;
      const optimisticLikes = Math.max(0, localBase + delta);

      const applyLocalLikes = (finalLikes: number) => {
        lastLocalMutationAtRef.current = Date.now();
        const prevList = configRef.current.campusOverviewVideos || [];
        const updatedList = prevList.map((v) =>
          v.id === videoId ? { ...v, likesCount: finalLikes } : v
        );
        const nextCfg = { ...configRef.current, campusOverviewVideos: updatedList };
        configRef.current = nextCfg;
        setConfig(nextCfg);
        return nextCfg;
      };

      let updatedCfg = applyLocalLikes(optimisticLikes);

      if (!supabase) {
        return { likesCount: optimisticLikes, error: null };
      }

      const nowIso = new Date().toISOString();
      try {
        const { data: existingRow, error: readErr } = await supabase
          .from('campus_videos')
          .select('id, likes_count')
          .eq('id', videoId)
          .maybeSingle();

        let authoritativeLikes = optimisticLikes;

        if (!readErr && existingRow) {
          authoritativeLikes = Math.max(0, Number(existingRow.likes_count || 0) + delta);
          const { error: updErr } = await supabase
            .from('campus_videos')
            .update({ likes_count: authoritativeLikes, updated_at: nowIso })
            .eq('id', videoId);
          if (updErr) {
            return { likesCount: optimisticLikes, error: updErr.message };
          }
          updatedCfg = applyLocalLikes(authoritativeLikes);
        } else if (!readErr && idx >= 0) {
          const vid = updatedCfg.campusOverviewVideos[idx];
          const { error: insErr } = await supabase.from('campus_videos').upsert(
            {
              id: vid.id,
              title: vid.title || '',
              subtitle: vid.subtitle || '',
              video_url: vid.videoUrl || '',
              likes_count: authoritativeLikes,
              display_order: idx,
              updated_at: nowIso
            },
            { onConflict: 'id' }
          );
          if (insErr) {
            return { likesCount: optimisticLikes, error: insErr.message };
          }
        }

        // Also update main school_config snapshot so both storage sources stay consistent
        await supabase
          .from('school_config')
          .update({ data: updatedCfg, updated_at: nowIso })
          .eq('id', 'main');

        return { likesCount: authoritativeLikes, error: null };
      } catch (err) {
        return {
          likesCount: optimisticLikes,
          error: err instanceof Error ? err.message : 'Failed to update like count.'
        };
      }
    },
    []
  );

  const seedDefaultsToSupabase = async (
    preserveCurrent = false
  ): Promise<{ error: string | null }> => {
    if (!supabase) {
      return { error: 'Supabase is not configured.' };
    }

    const baseConfig = preserveCurrent ? configRef.current : SCHOOL_CONFIG;
    const defaultAssetPaths = [
      '/assets/aistudio/srt_logo_0bf6b9de.jpg',
      '/assets/images/hero_campus_main_1794568487684.jpg',
      '/assets/images/hero_smart_classroom_1794568487956.jpg',
      '/assets/images/correspondent_portrait_1794568490059.jpg',
      '/assets/images/science_robotics_lab_1794568491080.jpg',
      '/assets/images/sports_athletics_complex_1794568490686.jpg'
    ];

    const urlMap: Record<string, string> = {};
    for (const localUrl of defaultAssetPaths) {
      try {
        const res = await fetch(localUrl);
        if (!res.ok) continue;
        const blob = await res.blob();
        const fileName = localUrl.split('/').pop() || 'image.jpg';
        const remotePath = `defaults/${fileName}`;
        const { error: upErr } = await supabase.storage
          .from(SCHOOL_ASSETS_BUCKET)
          .upload(remotePath, blob, {
            upsert: true,
            contentType: blob.type || 'image/jpeg'
          });
        if (!upErr) {
          const { data } = supabase.storage.from(SCHOOL_ASSETS_BUCKET).getPublicUrl(remotePath);
          if (data?.publicUrl) {
            urlMap[fileName] = data.publicUrl;
          }
        }
      } catch {
        // Keep local path fallback if fetch/upload fails
      }
    }

    const toSeededUrl = (u: string | undefined): string => {
      const normalized = normalizeAssetPath(u);
      if (!normalized || normalized.startsWith('http')) return normalized;
      const fname = normalized.split('/').pop() || '';
      return urlMap[fname] || normalized;
    };

    const seededConfig: SchoolConfigType = {
      ...SCHOOL_CONFIG,
      ...baseConfig,
      logo: toSeededUrl(baseConfig.logo || DEFAULT_SCHOOL_LOGO),
      correspondent: {
        ...SCHOOL_CONFIG.correspondent,
        ...baseConfig.correspondent,
        photo: toSeededUrl(baseConfig.correspondent?.photo || SCHOOL_CONFIG.correspondent.photo)
      },
      heroSlides: (baseConfig.heroSlides || SCHOOL_CONFIG.heroSlides).map((s) => {
        const seededImg = toSeededUrl(s.image_url ?? s.image);
        return {
          ...s,
          image: seededImg,
          image_url: seededImg
        };
      }),
      facilitiesTabs: (baseConfig.facilitiesTabs || SCHOOL_CONFIG.facilitiesTabs).map((t) => ({
        ...t,
        image: toSeededUrl(t.image)
      })),
      gallery: (baseConfig.gallery || SCHOOL_CONFIG.gallery).map((g) => ({
        ...g,
        image: toSeededUrl(g.image)
      })),
      advertisements: (baseConfig.advertisements || SCHOOL_CONFIG.advertisements).map((a) => ({
        ...a,
        image: toSeededUrl(a.image)
      })),
      socialFeed: (baseConfig.socialFeed || SCHOOL_CONFIG.socialFeed).map((s) => ({
        ...s,
        image: toSeededUrl(s.image)
      }))
    };

    lastLocalMutationAtRef.current = Date.now();
    configRef.current = seededConfig;
    setConfig(seededConfig);
    return persistConfigToSupabase(seededConfig);
  };

  const resetConfigToDefaults = async () => {
    await seedDefaultsToSupabase(false);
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
    try {
      window.sessionStorage.setItem('srt_admin_oauth_pending', '1');
    } catch {
      // ignore
    }
    const isLocalDev =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const oauthRedirectUrl = isLocalDev
      ? `${window.location.origin}/#admin`
      : 'https://www.srtsathy.in/#admin';

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: oauthRedirectUrl
      }
    });
    if (error) {
      try {
        window.sessionStorage.removeItem('srt_admin_oauth_pending');
      } catch {
        // ignore
      }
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

  const addEnquiry = async (enquiry: SubmittedEnquiryRecord): Promise<{ error: string | null }> => {
    if (supabase) {
      const { error } = await supabase.from('enquiries').insert({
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
      if (error) {
        setSyncError(error.message);
        return { error: error.message };
      }
    }
    setEnquiries((prev) => [enquiry, ...prev]);
    return { error: null };
  };

  const updateEnquiryRecord = async (
    referenceId: string,
    updates: Partial<SubmittedEnquiryRecord>
  ): Promise<{ error: string | null }> => {
    let nextItem: SubmittedEnquiryRecord | null = null;
    setEnquiries((prev) =>
      prev.map((item) => {
        if (item.referenceId === referenceId) {
          nextItem = { ...item, ...updates };
          return nextItem;
        }
        return item;
      })
    );
    if (supabase && nextItem) {
      const n = nextItem as SubmittedEnquiryRecord;
      const { error } = await supabase
        .from('enquiries')
        .update({
          student_name: n.studentName,
          parent_name: n.parentName,
          phone: n.phone,
          email: n.email,
          class_applying_for: n.classApplyingFor,
          board_preference: n.boardPreference,
          medium_preference: n.mediumPreference,
          message: n.message
        })
        .eq('reference_id', referenceId);
      if (error) {
        setSyncError(error.message);
        return { error: error.message };
      }
    }
    return { error: null };
  };

  const deleteEnquiry = async (referenceId: string) => {
    setEnquiries((prev) => prev.filter((item) => item.referenceId !== referenceId));
    if (!supabase) return;
    const { error } = await supabase.from('enquiries').delete().eq('reference_id', referenceId);
    if (error) setSyncError(error.message);
  };

  const deleteAllEnquiries = async () => {
    setEnquiries([]);
    if (!supabase) return;
    const { error } = await supabase.from('enquiries').delete().neq('reference_id', '');
    if (error) setSyncError(error.message);
  };

  const submitAdmissionApplication = async (
    input: StudentAdmissionApplicationInput
  ): Promise<{ record: AdmissionApplicationRecord; error: string | null }> => {
    if (!configRef.current.permissions.admissionsOpen) {
      return {
        record: {
          ...input,
          id: 'closed',
          referenceId: 'CLOSED',
          status: 'Pending',
          submittedAt: ''
        },
        error:
          configRef.current.admissions.closedMessage ||
          `Online admissions for ${configRef.current.academicYear} are currently closed by the school administration.`
      };
    }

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

    if (supabase) {
      const { error } = await supabase
        .from('admission_applications')
        .insert(mapAdmissionRecordToRow(record));
      if (error) {
        setSyncError(error.message);
        return { record, error: error.message };
      }
    }

    setPendingAdmissions((prev) => [record, ...prev]);
    return { record, error: null };
  };

  const updateAdmissionRecord = async (
    id: string,
    updates: Partial<AdmissionApplicationRecord>
  ): Promise<{ error: string | null }> => {
    let updatedRec: AdmissionApplicationRecord | null = null;
    const applyMap = (list: AdmissionApplicationRecord[]) =>
      list.map((item) => {
        if (item.id === id) {
          updatedRec = { ...item, ...updates };
          return updatedRec;
        }
        return item;
      });
    setPendingAdmissions(applyMap);
    setApprovalHistory(applyMap);
    setRejectionHistory(applyMap);

    if (supabase && updatedRec) {
      const row = mapAdmissionRecordToRow(updatedRec);
      const { error } = await supabase
        .from('admission_applications')
        .update({
          student_name: row.student_name,
          class_and_section: row.class_and_section,
          date_of_birth: row.date_of_birth,
          gender: row.gender,
          residence_type: row.residence_type,
          parent_name: row.parent_name,
          parent_phone: row.parent_phone,
          google_mail_id: row.google_mail_id,
          address: row.address
        })
        .eq('id', id);
      if (error) {
        setSyncError(error.message);
        return { error: error.message };
      }
    }
    return { error: null };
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
      const { error } = await supabase
        .from('admission_applications')
        .update({ status: 'Approved', reviewed_at: reviewedAt })
        .eq('id', id);
      if (error) setSyncError(error.message);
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
      const { error } = await supabase
        .from('admission_applications')
        .update({ status: 'Rejected', reviewed_at: reviewedAt })
        .eq('id', id);
      if (error) setSyncError(error.message);
    }
  };

  const deletePendingAdmission = async (id: string) => {
    setPendingAdmissions((prev) => deleteHistoryRecord(prev, id));
    if (supabase) {
      const { error } = await supabase.from('admission_applications').delete().eq('id', id);
      if (error) setSyncError(error.message);
    }
  };

  const deleteAllPendingAdmissions = async () => {
    setPendingAdmissions([]);
    if (supabase) {
      const { error } = await supabase.from('admission_applications').delete().eq('status', 'Pending');
      if (error) setSyncError(error.message);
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
        syncAlumniToDedicatedTables,
        syncMediaToDedicatedTables,
        toggleCampusVideoLike,
        seedDefaultsToSupabase,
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
        updateEnquiryRecord,
        deleteEnquiry,
        deleteAllEnquiries,
        pendingAdmissions,
        approvalHistory,
        rejectionHistory,
        nextAdmissionNumber,
        submitAdmissionApplication,
        updateAdmissionRecord,
        refreshAllFromSupabase,
        approveAdmission,
        rejectAdmission,
        deletePendingAdmission,
        deleteAllPendingAdmissions,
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
