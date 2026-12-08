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

const MainAppContent: React.FC = () => {
  const { config, isAdminUnlocked } = useSchoolConfig();

  const [selectedEventAlbumId, setSelectedEventAlbumId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseEventGalleryHash(window.location.hash);
  });

  const [viewMode, setViewMode] = useState<
    'public' | 'apply-admission' | 'alumni' | 'event-gallery' | 'admin'
  >(() => {
    if (typeof window === 'undefined') return 'public';
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path === '/admin' || window.location.hash === '#admin') return 'admin';
    if (window.location.hash === '#apply-admission') return 'apply-admission';
    if (window.location.hash === '#alumni-toppers') return 'alumni';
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

  // Update document title and robots directive per view (admin stays noindex, public stays index, follow)
  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (viewMode === 'admin') {
      document.title = 'Admin Control Center | SRT Universal School';
      if (robotsMeta) {
        robotsMeta.setAttribute('content', 'noindex, nofollow');
      }
    } else if (viewMode === 'apply-admission') {
      document.title = 'Online Admission Application | SRT Universal School, Sathyamangalam';
      if (robotsMeta) {
        robotsMeta.setAttribute('content', 'index, follow');
      }
    } else if (viewMode === 'alumni') {
      document.title = 'Alumni of SRTians & Recent 5 Years Toppers | SRT Universal School';
      if (robotsMeta) {
        robotsMeta.setAttribute('content', 'index, follow');
      }
    } else if (viewMode === 'event-gallery') {
      document.title = 'Event Photo Gallery | SRT Universal School, Sathyamangalam';
      if (robotsMeta) {
        robotsMeta.setAttribute('content', 'index, follow');
      }
    } else {
      document.title =
        'SRT Universal School, Sathyamangalam | Best School in Sathyamangalam · Admissions Open';
      if (robotsMeta) {
        robotsMeta.setAttribute(
          'content',
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        );
      }
    }
  }, [viewMode]);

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
          />
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <SchoolProvider>
      <MainAppContent />
    </SchoolProvider>
  );
}
