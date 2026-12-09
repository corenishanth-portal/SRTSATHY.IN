/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SchoolProvider } from './context/SchoolContext';
import { useSchoolConfig } from './context/schoolContextCore';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutAndStats } from './components/AboutAndStats';
import { AdmissionsSection } from './components/AdmissionsSection';
import { AcademicsAndGallery } from './components/AcademicsAndGallery';
import { AchievementsAndNews } from './components/AchievementsAndNews';
import { ContactAndFooter } from './components/ContactAndFooter';
import { AdminSettingsPage } from './components/AdminSettingsPage';
import { AdmissionQuestionForm } from './components/AdmissionQuestionForm';
import { AlumniAndToppersPage } from './components/AlumniAndToppersPage';
import { EventGalleryPage } from './components/EventGalleryPage';
import { AdvertisementPopupModal } from './components/AdvertisementPopupModal';
import {
  getActiveAdvertisements,
  selectRotatedAdvertisement
} from './utils/schoolUtils';

const STORAGE_KEY_LAST_AD_INDEX = 'srt_school_last_ad_index_v1';

function parseEventGalleryHash(hash: string): string | null {
  if (!hash.startsWith('#event-gallery')) return null;
  const parts = hash.split('/');
  if (parts.length < 2 || !parts[1]) return null;
  try {
    return decodeURIComponent(parts.slice(1).join('/'));
  } catch {
    return parts[1];
  }
}

function setMetaTag(attrName: 'name' | 'property', attrValue: string, content: string) {
  const el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (el && content) {
    el.setAttribute('content', content);
  }
}

interface MainAppContentProps {
  initialRoute?: string;
}

const MainAppContent: React.FC<MainAppContentProps> = ({ initialRoute }) => {
  const { config, isAdminUnlocked } = useSchoolConfig();

  const [selectedEventAlbumId, setSelectedEventAlbumId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseEventGalleryHash(window.location.hash);
  });

  const [viewMode, setViewMode] = useState<
    'public' | 'apply-admission' | 'alumni' | 'event-gallery' | 'admin'
  >(() => {
    if (typeof window === 'undefined') {
      if (initialRoute === '/alumni') return 'alumni';
      if (initialRoute === '/apply') return 'apply-admission';
      return 'public';
    }
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path === '/admin' || window.location.hash === '#admin') return 'admin';
    if (path === '/apply' || window.location.hash === '#apply-admission') return 'apply-admission';
    if (path === '/alumni' || window.location.hash === '#alumni-toppers') return 'alumni';
    if (window.location.hash.startsWith('#event-gallery')) return 'event-gallery';
    try {
      if (
        window.sessionStorage.getItem('srt_admin_oauth_pending') === '1' ||
        new URLSearchParams(window.location.search).has('code')
      ) {
        return 'admin';
      }
    } catch {
      // ignore
    }
    return 'public';
  });

  // Scroll to matching section when landing directly on /about, /admissions, /facilities, /gallery, /contact
  useEffect(() => {
    if (viewMode !== 'public') return;
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const pathSectionMap: Record<string, string> = {
      '/about': 'about',
      '/admissions': 'admissions',
      '/facilities': 'academics',
      '/gallery': 'gallery',
      '/contact': 'contact'
    };
    const targetId = pathSectionMap[path];
    if (targetId) {
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [viewMode]);

  // Restore #admin hash cleanly after Google OAuth PKCE callback finishes
  useEffect(() => {
    try {
      const pending = window.sessionStorage.getItem('srt_admin_oauth_pending') === '1';
      if ((pending && isAdminUnlocked) || (isAdminUnlocked && new URLSearchParams(window.location.search).has('code'))) {
        window.sessionStorage.removeItem('srt_admin_oauth_pending');
        window.history.replaceState(null, document.title, '/#admin');
        setViewMode('admin');
      }
    } catch {
      // ignore
    }
  }, [isAdminUnlocked]);

  const activeAds = getActiveAdvertisements(config.advertisements);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [currentAdIndex, setCurrentAdIndex] = useState(0);

  const openRotatedAdPopup = () => {
    if (!config.permissions.showAdPopup || activeAds.length === 0) return;

    let prevIndex: number | null = null;
    try {
      const savedIdx = window.sessionStorage.getItem(STORAGE_KEY_LAST_AD_INDEX);
      if (savedIdx !== null) {
        const parsed = parseInt(savedIdx, 10);
        if (!Number.isNaN(parsed)) {
          prevIndex = parsed;
        }
      }
    } catch {
      // ignore
    }

    const rotated = selectRotatedAdvertisement(config.advertisements, prevIndex);
    setCurrentAdIndex(rotated.nextIndex);
    try {
      window.sessionStorage.setItem(STORAGE_KEY_LAST_AD_INDEX, String(rotated.nextIndex));
    } catch {
      // ignore
    }
    setAdModalOpen(true);
  };

  // Rotate to a different advertisement every time the public page is opened, refreshed, or restored
  useEffect(() => {
    if (viewMode !== 'public') {
      setAdModalOpen(false);
      return;
    }
    openRotatedAdPopup();

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        openRotatedAdPopup();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
    // Run on initial mount, every page refresh, and whenever returning to the public view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  // Sync document title, meta description, keywords, OpenGraph, Twitter, canonical URL & robots directive live
  useEffect(() => {
    const seo = config.globalCms?.seo;
    const baseUrl = (seo?.canonicalBase || 'https://www.srtsathy.in').replace(/\/+$/, '');
    const defaultTitle =
      seo?.siteTitle || `${config.name}, Sathyamangalam | Admissions ${config.academicYear}`;
    const defaultDesc =
      seo?.metaDescription ||
      `${config.officialRegisteredName} (Est. ${config.establishedYear}, UDISE: ${config.udiseCode}) in Sathyamangalam, Erode, Tamil Nadu.`;
    const ogImg =
      seo?.ogImage || `${baseUrl}/assets/images/hero_campus_main_1794568487684.jpg`;

    const currentPath =
      typeof window !== 'undefined'
        ? window.location.pathname.replace(/\/+$/, '') || '/'
        : '/';

    let pageTitle = defaultTitle;
    let pageDesc = defaultDesc;
    let canonicalHref = currentPath === '/' ? `${baseUrl}/` : `${baseUrl}${currentPath}`;
    let robotsDirective =
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    if (viewMode === 'public' && currentPath !== '/') {
      const publicRouteMeta: Record<string, { title: string; desc: string }> = {
        '/about': {
          title: `About Us & Campus Showcase | ${config.name}, Sathyamangalam`,
          desc: `Learn about ${config.officialRegisteredName} (Est. ${config.establishedYear}, UDISE: ${config.udiseCode}) in Sathyamangalam, our vision, campus showcase tour, and day-cum-residential education.`
        },
        '/admissions': {
          title: `Admissions Open ${config.academicYear} | ${config.name}, Sathyamangalam`,
          desc: `Apply online for Nursery / Pre-KG to Class 12 admissions at ${config.name}, Sathyamangalam. View admission steps, eligibility, documents, and download PDF forms.`
        },
        '/facilities': {
          title: `Academics & Campus Facilities | ${config.name}, Sathyamangalam`,
          desc: `Explore digital smart classrooms, Atal Tinkering Lab, science & computer labs, reading library, hostel boarding homes, and sports complex at ${config.name}.`
        },
        '/gallery': {
          title: `Campus Photo Gallery & Events | ${config.name}, Sathyamangalam`,
          desc: `View campus photos, Annual Day celebrations, Sports Meet highlights, and school event albums at ${config.name}, Sathyamangalam.`
        },
        '/contact': {
          title: `Contact Us & Campus Location | ${config.name}, Sathyamangalam`,
          desc: `Contact ${config.name} at ${config.contact.addressLine1}, ${config.contact.addressLine2}. Call ${config.contact.phoneAdmissions} or send an enquiry online.`
        }
      };
      if (publicRouteMeta[currentPath]) {
        pageTitle = publicRouteMeta[currentPath].title;
        pageDesc = publicRouteMeta[currentPath].desc;
      }
    }

    if (viewMode === 'admin') {
      pageTitle = `Admin Control Center | ${config.name}`;
      canonicalHref = `${baseUrl}/admin`;
      robotsDirective = 'noindex, nofollow';
    } else if (viewMode === 'apply-admission') {
      pageTitle = `Online Admission Application (${config.academicYear}) | ${config.name}`;
      pageDesc = `Apply online for Nursery / Pre-KG to Class 12 admissions at ${config.name}, Sathyamangalam.`;
      canonicalHref = `${baseUrl}/apply`;
      robotsDirective = 'index, follow';
    } else if (viewMode === 'alumni') {
      pageTitle = `Alumni of SRTians & Recent 5 Years Toppers | ${config.name}`;
      pageDesc = `Explore proud Doctors, Engineers, and recent Board Exam Toppers from ${config.name}, Sathyamangalam.`;
      canonicalHref = `${baseUrl}/alumni`;
      robotsDirective = 'index, follow';
    } else if (viewMode === 'event-gallery') {
      const album =
        (selectedEventAlbumId
          ? (config.eventGalleries || []).find((a) => a.id === selectedEventAlbumId)
          : undefined) || config.eventGalleries?.[0];
      pageTitle = album
        ? `${album.title} · Campus Photo Gallery | ${config.name}`
        : `Event Photo Gallery | ${config.name}`;
      pageDesc = album?.description || defaultDesc;
      canonicalHref = `${baseUrl}/gallery`;
      robotsDirective = 'index, follow';
    }

    document.title = pageTitle;
    setMetaTag('name', 'robots', robotsDirective);
    setMetaTag('name', 'googlebot', viewMode === 'admin' ? 'noindex, nofollow' : 'index, follow');
    setMetaTag('name', 'description', pageDesc);
    if (seo?.keywords) {
      setMetaTag('name', 'keywords', seo.keywords);
    }
    setMetaTag('name', 'author', config.name);

    setMetaTag('property', 'og:site_name', config.name);
    setMetaTag('property', 'og:url', canonicalHref);
    setMetaTag('property', 'og:title', pageTitle);
    setMetaTag('property', 'og:description', pageDesc);
    setMetaTag('property', 'og:image', ogImg);

    setMetaTag('name', 'twitter:title', pageTitle);
    setMetaTag('name', 'twitter:description', pageDesc);
    setMetaTag('name', 'twitter:image', ogImg);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', canonicalHref);
    }
  }, [
    viewMode,
    selectedEventAlbumId,
    config.name,
    config.officialRegisteredName,
    config.establishedYear,
    config.udiseCode,
    config.academicYear,
    config.contact.addressLine1,
    config.contact.addressLine2,
    config.contact.phoneAdmissions,
    config.globalCms?.seo,
    config.eventGalleries
  ]);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setViewMode('admin');
      } else if (window.location.hash === '#apply-admission') {
        if (config.permissions.admissionsOpen) {
          setViewMode('apply-admission');
        } else {
          setViewMode('public');
          window.history.replaceState(null, document.title, `${window.location.pathname}#admissions`);
          setTimeout(() => {
            document.getElementById('admissions')?.scrollIntoView({ behavior: 'smooth' });
          }, 60);
        }
      } else if (window.location.hash === '#alumni-toppers') {
        setViewMode('alumni');
      } else if (window.location.hash.startsWith('#event-gallery')) {
        setSelectedEventAlbumId(parseEventGalleryHash(window.location.hash));
        setViewMode('event-gallery');
      } else {
        setViewMode('public');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [config.permissions.admissionsOpen]);

  // Close the dedicated admission route automatically whenever admissionsOpen is turned off in Admin
  useEffect(() => {
    if (!config.permissions.admissionsOpen && viewMode === 'apply-admission') {
      setViewMode('public');
      if (window.location.hash === '#apply-admission') {
        window.history.replaceState(null, document.title, `${window.location.pathname}#admissions`);
      }
      setTimeout(() => {
        document.getElementById('admissions')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [config.permissions.admissionsOpen, viewMode]);

  const handleOpenAdmissionQuestionPage = () => {
    if (!config.permissions.admissionsOpen) {
      setViewMode('public');
      window.history.replaceState(null, document.title, `${window.location.pathname}#admissions`);
      document.getElementById('admissions')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setViewMode('apply-admission');
    window.history.replaceState(null, document.title, `${window.location.pathname}#apply-admission`);
    window.scrollTo(0, 0);
  };

  const handleOpenAlumniPage = () => {
    setViewMode('alumni');
    window.history.replaceState(null, document.title, `${window.location.pathname}#alumni-toppers`);
    window.scrollTo(0, 0);
  };

  const handleOpenEventGalleryPage = (albumId: string) => {
    setSelectedEventAlbumId(albumId);
    setViewMode('event-gallery');
    window.history.pushState(
      null,
      document.title,
      `${window.location.pathname}#event-gallery/${encodeURIComponent(albumId)}`
    );
    window.scrollTo(0, 0);
  };

  const handleBackToGallerySection = () => {
    setViewMode('public');
    window.history.pushState(null, document.title, `${window.location.pathname}#gallery`);
    setTimeout(() => {
      document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleOpenAdminPage = () => {
    setViewMode('admin');
    window.scrollTo(0, 0);
  };

  const handleBackToPublicSite = () => {
    if (
      window.location.hash === '#admin' ||
      window.location.hash === '#apply-admission' ||
      window.location.hash === '#alumni-toppers' ||
      window.location.hash.startsWith('#event-gallery')
    ) {
      window.history.pushState('', document.title, window.location.pathname);
    }
    setViewMode('public');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavbarNavigate = (sectionId: string) => {
    if (sectionId === 'alumni-toppers') {
      handleOpenAlumniPage();
      return;
    }
    setViewMode('public');
    window.history.replaceState(null, document.title, `${window.location.pathname}#${sectionId}`);
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleManualOpenAdPopup = () => {
    if (activeAds.length === 0) return;
    const rotated = selectRotatedAdvertisement(config.advertisements, currentAdIndex);
    setCurrentAdIndex(rotated.nextIndex);
    try {
      window.sessionStorage.setItem(STORAGE_KEY_LAST_AD_INDEX, String(rotated.nextIndex));
    } catch {
      // ignore
    }
    setAdModalOpen(true);
  };

  return (
    <>
      {viewMode === 'admin' ? (
        <AdminSettingsPage onBackToSite={handleBackToPublicSite} />
      ) : (
        <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
          {/* Persistent Sticky Navigation Header on Every Page */}
          <Navbar
            onNavigate={handleNavbarNavigate}
            onApplyForAdmission={handleOpenAdmissionQuestionPage}
            onOpenAdPopup={handleManualOpenAdPopup}
            onOpenAdmin={handleOpenAdminPage}
          />

          {viewMode === 'apply-admission' ? (
            <AdmissionQuestionForm
              isStandalonePage
              idPrefix="page-adm"
              onBackToHome={handleBackToPublicSite}
              onOpenAdmin={handleOpenAdminPage}
            />
          ) : viewMode === 'alumni' ? (
            <AlumniAndToppersPage
              onBackToHome={handleBackToPublicSite}
              onApplyForAdmission={handleOpenAdmissionQuestionPage}
            />
          ) : viewMode === 'event-gallery' ? (
            <EventGalleryPage
              albumId={selectedEventAlbumId}
              onSelectAlbum={handleOpenEventGalleryPage}
              onBackToGallery={handleBackToGallerySection}
            />
          ) : (
            <main className="flex-1 w-full max-w-[100vw] overflow-x-clip">
              {/* 1. Hero Section + Announcement Ticker + Doctors & Engineers Showcase */}
              <HeroSection
                onApplyForAdmission={handleOpenAdmissionQuestionPage}
                onOpenAlumniPage={handleOpenAlumniPage}
                onOpenEventGalleryPage={handleOpenEventGalleryPage}
                onNavigateSection={handleNavbarNavigate}
              />

              {/* 2. About Us (Correspondent PRANAV.J), 3. Why Choose SRT, 4. Animated Statistics */}
              <AboutAndStats />

              {/* 5. Admissions (Timeline, Eligibility, Documents, PDF Prospectus & PDF Application Form) */}
              <AdmissionsSection
                onApplyForAdmission={handleOpenAdmissionQuestionPage}
                onOpenAdmin={handleOpenAdminPage}
              />

              {/* 6. Academics & Facilities Tabs, 7. Events & Gallery + Dedicated Event Gallery Page + Calendar */}
              <AcademicsAndGallery onOpenEventGallery={handleOpenEventGalleryPage} />

              {/* 8. Achievements & Testimonials Carousel, 9. News & Announcements */}
              <AchievementsAndNews />

              {/* 10. Contact Us & Map, 11. Social Media Hub, 12. Footer */}
              <ContactAndFooter onOpenAdmin={handleOpenAdminPage} />
            </main>
          )}

          {/* Rotating Advertisement Pop-Up Modal (Shows a Different Ad Each Time Opened) */}
          <AdvertisementPopupModal
            isOpen={adModalOpen}
            onClose={() => setAdModalOpen(false)}
            activeAds={activeAds}
            currentAdIndex={currentAdIndex}
            onSelectAdIndex={(idx) => {
              setCurrentAdIndex(idx);
              try {
                window.sessionStorage.setItem(STORAGE_KEY_LAST_AD_INDEX, String(idx));
              } catch {
                // ignore
              }
            }}
            onApplyForAdmission={handleOpenAdmissionQuestionPage}
            onOpenAlumniPage={handleOpenAlumniPage}
            onOpenEventGalleryPage={handleOpenEventGalleryPage}
            onNavigateSection={handleNavbarNavigate}
          />
        </div>
      )}
    </>
  );
};

export default function App({ initialRoute }: { initialRoute?: string } = {}) {
  return (
    <SchoolProvider>
      <MainAppContent initialRoute={initialRoute} />
    </SchoolProvider>
  );
}
