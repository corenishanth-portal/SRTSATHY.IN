import React, { useState } from 'react';
import { Menu, X, Sparkles, ArrowRight, Lock } from 'lucide-react';
import { useSchoolConfig } from '../context/SchoolContext';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';

interface NavbarProps {
  onNavigate?: (sectionId: string) => void;
  onApplyForAdmission?: () => void;
  onOpenLogoShowcase?: () => void;
  onOpenAdPopup?: () => void;
  onOpenAdmin?: () => void;
}

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Admissions', href: '#admissions' },
  { label: 'Academics', href: '#academics' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Contact', href: '#contact' }
];

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  onApplyForAdmission,
  onOpenLogoShowcase,
  onOpenAdPopup,
  onOpenAdmin
}) => {
  const { config } = useSchoolConfig();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setMobileMenuOpen(false);
    if (onNavigate) {
      e.preventDefault();
      const targetId = href.replace('#', '');
      onNavigate(targetId);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  return (
    <header className="sticky top-0 z-40 w-full max-w-[100vw] bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8 h-16">
        {/* Zone 1: Animated School Logo Emblem + Brand Name (auto-shrinking on narrow phones) */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          <button
            type="button"
            onClick={() => {
              if (onOpenLogoShowcase) {
                onOpenLogoShowcase();
              }
            }}
            aria-label="Open Animated School Logo View"
            title="Click to open Animated School Logo Showcase"
            className="relative group flex items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-amber-500 cursor-pointer shrink-0"
          >
            <span
              aria-hidden="true"
              className="absolute -inset-0.5 sm:-inset-1 rounded-xl border border-dashed border-amber-500/60 animate-crest-halo pointer-events-none"
            />
            <img
              src={logoSrc}
              alt={`${config.name} Official Logo`}
              className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full object-contain bg-white p-0.5 border-2 border-amber-500/85 shadow-sm contrast-110 saturate-110 group-hover:scale-110 transition-transform animate-logo-zoom-pulse shrink-0"
            />
          </button>

          <a
            href="#hero"
            onClick={(e) => handleLinkClick(e, '#hero')}
            className="font-display text-sm sm:text-lg lg:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate focus-visible:outline-2 focus-visible:outline-amber-500 rounded min-w-0"
          >
            {config.name}
          </a>
        </div>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href)}
              className="hover:text-blue-900 dark:hover:text-amber-400 underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 py-1"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Action + Mobile Hamburger Button */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {onOpenAdPopup && (
            <button
              type="button"
              onClick={onOpenAdPopup}
              aria-label="View School Advertisements"
              title="Open Rotating School Advertisement Pop-Up"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-950 dark:text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Highlights Ad</span>
            </button>
          )}

          {onApplyForAdmission && config.permissions.admissionsOpen ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onApplyForAdmission();
              }}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
            >
              <span className="sm:hidden">Apply Now</span>
              <span className="hidden sm:inline">Apply for Admission</span>
            </button>
          ) : (
            <a
              href="#admissions"
              onClick={(e) => handleLinkClick(e, '#admissions')}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              {config.permissions.admissionsOpen ? 'Admissions' : 'Admissions Info'}
            </a>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 pt-2 pb-5 space-y-1.5 max-h-[85dvh] overflow-y-auto"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href)}
              className="block px-3 py-2.5 rounded-lg text-sm sm:text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              {link.label}
            </a>
          ))}

          {onApplyForAdmission && config.permissions.admissionsOpen && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onApplyForAdmission();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <span>Apply for Admission</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="pt-2 grid grid-cols-2 gap-2">
            {onOpenLogoShowcase && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogoShowcase();
                }}
                className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-amber-300 text-center cursor-pointer"
              >
                Animated Logo View
              </button>
            )}
            {onOpenAdPopup && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdPopup();
                }}
                className="px-3 py-2 rounded-lg bg-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-300 text-center cursor-pointer"
              >
                View School Ads
              </button>
            )}
          </div>

          {onOpenAdmin && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdmin();
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-400 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Admin Settings</span>
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};
