/**
 * ============================================================================
 * SRT UNIVERSAL SCHOOL – CENTRALIZED CONFIGURATION & CONTENT FILE
 * ============================================================================
 * Non-developers and administrators can easily edit school details, contact
 * numbers, admission dates, PDF application form template, rotating pop-up
 * advertisements, gallery photos, events, toppers, testimonials, and notices.
 */

export type HeroFitMode = 'contain' | 'cover' | 'fill';

export type HeroObjectPosition =
  | 'left top'
  | 'center top'
  | 'right top'
  | 'left center'
  | 'center center'
  | 'right center'
  | 'left bottom'
  | 'center bottom'
  | 'right bottom';

export interface HeroSlide {
  id: string;
  image: string;
  image_url?: string;
  fit_mode?: HeroFitMode;
  object_position?: HeroObjectPosition;
  bg_color?: string;
  blurred_fill?: boolean;
  overlay_opacity?: number;
  subtitle: string;
  title: string;
  description: string;
  highlightMetric: string;
}

export interface WhyChooseItem {
  id: string;
  number: string;
  title: string;
  description: string;
  metric: string;
  iconName: 'GraduationCap' | 'MonitorPlay' | 'Trophy' | 'ShieldCheck' | 'Bus' | 'Palette';
  featured?: boolean;
}

export interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  detail: string;
}

export interface AdmissionStep {
  step: string;
  title: string;
  timeline: string;
  description: string;
}

export interface FacilityTab {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  highlights: string[];
  timings: string;
  capacity: string;
}

export type GalleryCategory = 'All' | 'Annual Day' | 'Sports Day' | 'Cultural' | 'Festivals' | 'Achievements';

export interface GalleryItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'All'>;
  date: string;
  image: string;
  caption: string;
  aspect: 'wide' | 'tall' | 'standard';
}

export interface UpcomingEvent {
  id: string;
  date: string;
  month: string;
  day: string;
  title: string;
  category: string;
  time: string;
  venue: string;
  description: string;
}

export interface TopperItem {
  id: string;
  name: string;
  grade: string;
  score: string;
  stream: string;
  achievement: string;
  photo?: string;
}

export interface GlobalCmsNavLabels {
  about: string;
  admissions: string;
  academics: string;
  alumni: string;
  gallery: string;
  contact: string;
}

export interface GlobalCmsSectionCopy {
  campusTourBadge: string;
  whyChooseEyebrow: string;
  whyChooseTitle: string;
  whyChooseSubtitle: string;
  admissionsTitle: string;
  academicsEyebrow: string;
  academicsTitle: string;
  academicsSubtitle: string;
  galleryEyebrow: string;
  galleryTitle: string;
  gallerySubtitle: string;
  upcomingEventsEyebrow: string;
  upcomingEventsTitle: string;
  achievementsEyebrow: string;
  achievementsTitle: string;
  achievementsSubtitle: string;
  contactEyebrow: string;
  contactSubtitle: string;
  footerQuickLinksTitle: string;
  footerContactTitle: string;
  footerFollowTitle: string;
  footerFollowDescription: string;
  footerCopyrightNote: string;
  alumniPageTitle: string;
  alumniPageSubtitle: string;
  applyPageTitle: string;
  applyPageSubtitle: string;
  viewPhotosButton: string;
  backToGalleryButton: string;
  backToHomeButton: string;
}

export interface GlobalCmsSeoConfig {
  siteTitle: string;
  metaDescription: string;
  keywords: string;
  ogImage: string;
  canonicalBase: string;
}

export interface GlobalCmsConfig {
  navLabels: GlobalCmsNavLabels;
  sectionCopy: GlobalCmsSectionCopy;
  seo?: GlobalCmsSeoConfig;
}

export interface SiteButtonLabels {
  navApply: string;
  navAdmissionsInfo: string;
  navHighlightsAd: string;
  heroApply: string;
  heroAdmissionsClosed: string;
  heroContactUs: string;
  heroNextAd: string;
  admissionsApplyFullPage: string;
  admissionsDownloadProspectus: string;
  admissionsDownloadForm: string;
  admissionsPreviewTemplate: string;
}

export interface AwardItem {
  id: string;
  year: string;
  title: string;
  issuer: string;
  description: string;
}

export interface TestimonialItem {
  id: string;
  parentName: string;
  studentDetails: string;
  relationship: string;
  quote: string;
  outcome: string;
}

export interface NoticeItem {
  id: string;
  date: string;
  category: string;
  title: string;
  summary: string;
  fullText: string;
  attachmentLabel?: string;
}

export interface SocialPost {
  id: string;
  platform: 'Instagram' | 'YouTube';
  title: string;
  date: string;
  viewsOrLikes: string;
  image: string;
  duration?: string;
  link: string;
  likesCount?: number;
  pastedAt?: string;
}

export interface AlumniProfile {
  id: string;
  name: string;
  photo: string;
  marks: string;
  degreeAndCollege: string;
  description: string;
  passingYear: string;
  topPriority: boolean;
}

export interface RecentYearTopper {
  id: string;
  academicYear: string;
  grade: string;
  name: string;
  photo: string;
  marks: string;
  degreeAndCollege: string;
  description: string;
}

export interface CampusOverviewVideo {
  id: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  likesCount: number;
}

export interface LatestEventVideo {
  id: string;
  badgeLabel: string;
  title: string;
  youtubeUrl: string;
  description: string;
  eventDate: string;
}

export interface EventGalleryPhoto {
  id: string;
  url: string;
  caption?: string;
}

export interface EventGalleryAlbum {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'All'>;
  eventDate: string;
  description: string;
  photos: EventGalleryPhoto[];
}

export interface AdditionalDetailItem {
  id: string;
  label: string;
  value: string;
}

export type AdvertisementDestination =
  | 'apply-admission'
  | 'alumni-toppers'
  | 'event-gallery'
  | 'about'
  | 'campus-showcase'
  | 'latest-events'
  | 'why-srt'
  | 'admissions'
  | 'academics'
  | 'gallery'
  | 'achievements'
  | 'news'
  | 'contact'
  | 'social-media';

export const AD_DESTINATION_OPTIONS: { value: AdvertisementDestination; label: string }[] = [
  { value: 'apply-admission', label: 'Full-Page Online Admission Form' },
  { value: 'alumni-toppers', label: 'Alumni & Recent Toppers Page' },
  { value: 'event-gallery', label: 'Full Event Photo Gallery Page' },
  { value: 'latest-events', label: 'LATEST CELEBRATION · Event Videos' },
  { value: 'campus-showcase', label: 'Overall Campus Showcase Tour Video' },
  { value: 'admissions', label: 'Admissions & PDF Form Section' },
  { value: 'about', label: 'About School Section' },
  { value: 'why-srt', label: 'Why Choose SRT Section' },
  { value: 'academics', label: 'Academics & Facilities Section' },
  { value: 'gallery', label: 'Events & Photo Gallery Section' },
  { value: 'achievements', label: 'Achievements & Board Toppers Section' },
  { value: 'news', label: 'Latest News & Notices Section' },
  { value: 'contact', label: 'Contact & Live Map Section' },
  { value: 'social-media', label: 'Social Media Hub Section' }
];

export type AnnouncementBannerDestination = 'none' | AdvertisementDestination;
export type AnnouncementBannerStyle =
  | 'amber-text'
  | 'amber-pill'
  | 'emerald-pill'
  | 'white-pill'
  | 'red-pill';

export interface AnnouncementBannerConfig {
  openLabel: string;
  closedLabel: string;
  target: AnnouncementBannerDestination;
  style: AnnouncementBannerStyle;
}

export const BANNER_STYLE_OPTIONS: { value: AnnouncementBannerStyle; label: string }[] = [
  { value: 'amber-text', label: 'Amber Highlight Text' },
  { value: 'amber-pill', label: 'Amber Pill Button' },
  { value: 'emerald-pill', label: 'Emerald Pill Button' },
  { value: 'white-pill', label: 'White Pill Button' },
  { value: 'red-pill', label: 'Red Alert Pill Button' }
];

export interface AdvertisementItem {
  id: string;
  badgeText: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  highlightText: string;
  ctaText: string;
  ctaTarget: AdvertisementDestination;
  active: boolean;
}

export interface ApplicationFormTemplateField {
  id: string;
  section: 'Student Information' | 'Parent & Guardian Details' | 'Academic & Residential Details';
  label: string;
  placeholder: string;
}

export interface ApplicationFormTemplate {
  formTitle: string;
  formSubtitle: string;
  instructions: string;
  declarationText: string;
  officeUseText: string;
  customPdfDataUrl?: string;
  customPdfFileName?: string;
  fields: ApplicationFormTemplateField[];
}

export interface SchoolPermissions {
  siteTheme: 'light' | 'dark';
  showAnnouncementBanner: boolean;
  admissionsOpen: boolean;
  allowDocumentDownloads: boolean;
  showStatistics: boolean;
  showGallery: boolean;
  showAchievements: boolean;
  showNews: boolean;
  showSocialFeed: boolean;
  showFloatingWhatsApp: boolean;
  showAdPopup: boolean;
  useDedicatedAlumniTables?: boolean;
  useDedicatedMediaTables?: boolean;
}

// Public static default assets (bundled into dist/assets/images for production & local dev)
const IMG_CAMPUS = '/assets/images/hero_campus_main_1794568487684.jpg';
const IMG_CLASSROOM = '/assets/images/hero_smart_classroom_1794568487956.jpg';
const IMG_CORRESPONDENT = '/assets/images/correspondent_portrait_1794568490059.jpg';
const IMG_ROBOTICS = '/assets/images/science_robotics_lab_1794568491080.jpg';
const IMG_SPORTS = '/assets/images/sports_athletics_complex_1794568490686.jpg';

export const DEFAULT_ADMIN_PASSWORD = 'srtschool1527';
export const DEFAULT_SCHOOL_LOGO = '/assets/aistudio/srt_logo_0bf6b9de.jpg';

export const DEFAULT_GOOGLE_MAPS_SHARE_LINK =
  'https://maps.google.com/maps?aioh=3&udm=50&mstk=AUtExfCiviVitUmir4O4D0DYLW0O4F-wPvOQpG8theCBqFzy5q-PSXMfeLQjqmvCWSMIV1Y8caxEN6aajm_JJdBZHSr1C7L5E8ETFgqf-SSfzxwdJ26IFoZqJ2Hk04kelIK1onMMLEBMP6pn7UzjL44aA8Sp9KZyd5amPionsqeX7xthup_zFDb4jq8qnsC3zY5LECqQcAAF2-rJsnqSm2DzMPoBQMcf2b-jEVL4HI6W4EiszGnwhPXnRt8L39aXZNBc4mV-Uf2oyRcHuXco0eXoUPhNN8GD3HxXNABJubJK3HezfoMp5B8_MPu7UocdhSDi7zyfyzWpPldQXA&hl=en&pvq=Cg0vZy8xMWNuOTQ5MTg3Si5pIHdhbnQgbGl2ZSBsaXZlIG9ubHkgdGhpcyBsaWtlIHNob3dzIGluIG1hcCAuYmQSYhJgCg9zY2hvb2wgYnVpbGRpbmcKEXNjaG9vbCBwbGF5Z3JvdW5kCgpjbGFzc3Jvb21zCg5zY2hvb2wgbGlicmFyeQoRc3BvcnRzIGZhY2lsaXRpZXMKC3NjaG9vbCBnYXRlgAECkAED&fvr=1&vet=10CAAQoqAOahcKEwiYzM_3rbaYAxUAAAAAHQAAAAAQIw..i&cs=1&um=1&ie=UTF-8&fb=1&gl=in&sa=X&geocode=KfF2OaPCIKk7MUM2ZC3qjB54&daddr=SH-15,+Mettupatayam+Road,+South+Rangasamuthram,+Erode,+Mettupalayam,+Tamil+Nadu+641301';

export const DEFAULT_GOOGLE_MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=11.4952,77.2264+(SRT+Universal+School,+SH-15,+Mettupalayam+Road,+South+Rangasamuthram,+Sathyamangalam)&t=h&z=14&ie=UTF8&iwloc=&output=embed';

export const SCHOOL_CONFIG = {
  name: 'SRT Universal School',
  officialRegisteredName: 'SRT Universal Matriculation Higher Secondary School',
  establishedYear: '1999',
  udiseCode: '33101601003',
  schoolType: 'Co-educational, Private Unaided (Day-cum-Residential School)',
  studentTeacherRatio: 'Approximately 25:1 (~577 students supported by 22 qualified teachers)',
  logo: DEFAULT_SCHOOL_LOGO,
  tagline: 'Inspiring Young Minds Through Excellence, Integrity & Innovation Since 1999',
  academicYear: '2026–2027',
  permissions: {
    siteTheme: 'light',
    showAnnouncementBanner: true,
    admissionsOpen: true,
    allowDocumentDownloads: true,
    showStatistics: true,
    showGallery: true,
    showAchievements: true,
    showNews: true,
    showSocialFeed: true,
    showFloatingWhatsApp: true,
    showAdPopup: true,
    useDedicatedAlumniTables: false,
    useDedicatedMediaTables: true
  } as SchoolPermissions,
  buttonLabels: {
    navApply: 'Apply for Admission',
    navAdmissionsInfo: 'Admissions Info',
    navHighlightsAd: 'Highlights Ad',
    heroApply: 'Apply for Admission',
    heroAdmissionsClosed: 'Admissions Closed · View Info',
    heroContactUs: 'Contact Us',
    heroNextAd: 'Next Ad Popup',
    admissionsApplyFullPage: 'Apply for Admission (Full Page)',
    admissionsDownloadProspectus: 'Download Prospectus (PDF)',
    admissionsDownloadForm: 'Application Form (PDF)',
    admissionsPreviewTemplate: 'View PDF Template'
  } as SiteButtonLabels,
  announcementBanner: {
    openLabel: 'Admissions Open {{year}}:',
    closedLabel: 'Admissions Closed ({{year}}):',
    target: 'apply-admission',
    style: 'amber-text'
  } as AnnouncementBannerConfig,
  globalCms: {
    navLabels: {
      about: 'About',
      admissions: 'Admissions',
      academics: 'Academics',
      alumni: 'Alumni',
      gallery: 'Gallery',
      contact: 'Contact'
    },
    sectionCopy: {
      campusTourBadge: 'Overall Campus Showcase Tour',
      whyChooseEyebrow: 'The SRT Advantage',
      whyChooseTitle: 'Why Families Choose SRT Universal School',
      whyChooseSubtitle:
        'A harmonious blend of academic rigour, modern STEM infrastructure, personal mentorship, and safe residential care.',
      admissionsTitle: 'Transparent, Step-by-Step Admission Process',
      academicsEyebrow: 'Academics & Campus Infrastructure',
      academicsTitle: 'World-Class Facilities Designed for Deep Learning',
      academicsSubtitle:
        'Explore our smart classrooms, specialized STEM robotics labs, central library, sports complex, and GPS-enabled transport network.',
      galleryEyebrow: 'Campus Life & Vibrancy',
      galleryTitle: 'Events & Campus Photo Gallery',
      gallerySubtitle:
        'Filter moments from our Annual Day, Sports Meet, Cultural Confluence, Festivals, and National Achievements. Click View Photos on any event to open its full gallery page.',
      upcomingEventsEyebrow: 'Academic & Co-Curricular Calendar',
      upcomingEventsTitle: 'Upcoming Campus Events',
      achievementsEyebrow: 'Proven Academic & Institutional Track Record',
      achievementsTitle: 'Board Exam Toppers, Honours & Parent Voices',
      achievementsSubtitle:
        'Year after year, our scholars secure state ranks and admissions to premier institutions while our school is recognized for holistic innovation.',
      contactEyebrow: 'Get in Touch · Visit Our Campus',
      contactSubtitle:
        'Have questions about admissions, bus routes, or curriculum streams? Reach out to our administrative desk or visit our campus Monday through Saturday.',
      footerQuickLinksTitle: 'Quick Links',
      footerContactTitle: 'Contact & Location',
      footerFollowTitle: 'Follow Us',
      footerFollowDescription:
        'Stay connected with campus events, student achievements, and official updates across our social channels.',
      footerCopyrightNote: 'All rights reserved.',
      alumniPageTitle: 'Alumni of SRTians & Recent 5 Years Toppers',
      alumniPageSubtitle:
        'Celebrating our proud Doctors, Engineers, and academic distinction toppers who carry the SRT Universal School legacy across premier institutions.',
      applyPageTitle: 'Online Student Admission Application',
      applyPageSubtitle:
        'Complete the official online registration form below. Our Admissions Office will review your application and assign your official admission number.',
      viewPhotosButton: 'View Photos',
      backToGalleryButton: 'Back to Campus Gallery',
      backToHomeButton: 'Back to School Website'
    },
    seo: {
      siteTitle: 'SRT Universal School, Sathyamangalam | Best School in Sathyamangalam · Admissions Open',
      metaDescription:
        'SRT Universal School in Sathyamangalam, Erode, Tamil Nadu (Est. 1999) offers English-medium Nursery / Pre-KG to Class 12 education with smart classrooms, Atal Tinkering Lab, residential boarding, and online admissions.',
      keywords:
        'SRT Universal School, SRT School Sathyamangalam, SRT School, Best School in Sathyamangalam, SRT School Admissions, Matriculation School Erode, Sathyamangalam Day and Residential School, Nursery to Class 12',
      ogImage: 'https://www.srtsathy.in/assets/images/hero_campus_main_1794568487684.jpg',
      canonicalBase: 'https://www.srtsathy.in'
    }
  } as GlobalCmsConfig,
  correspondent: {
    name: 'PRANAV.J',
    designation: 'Correspondent & Managing Trustee, SRT Universal School',
    qualifications: 'Educational Leadership & Institutional Management',
    photo: IMG_CORRESPONDENT,
    welcomeHeadline: 'Building Future Leaders Rooted in Values, Discipline & Global Competence',
    welcomeMessage: [
      'Established in 1999—founded in the golden jubilee year of SRT Bus Transport—SRT Universal School (officially registered as SRT Universal Matriculation Higher Secondary School) is a private, co-educational day-cum-residential institution nestled inside the serene greenery of SRT Gardens in Sathyamangalam, Erode District.',
      'From our digital classrooms, reading library, and Atal Tinkering Lab to our residential boarding homes and outdoor sports playground, we provide holistic English-medium education from Nursery / Pre-KG up to Class 12 (Higher Secondary). We partner closely with parents so every child grows with curiosity, character, and confidence.'
    ],
    quote:
      'Every child enters our gates with boundless potential; our mission is to provide the wings, the compass, and the confidence to soar.'
  },
  boardAndMedium: 'Tamil Nadu State Board (Matriculation) · English Medium',
  classesOffered: 'Nursery / Pre-KG up to Class 12 (Higher Secondary)',
  affiliationCode: 'UDISE Code: 33101601003 · Est. 1999 (SRT Golden Jubilee Year)',
  contact: {
    addressLine1: 'SRT Gardens, SH-15, Mettupalayam Road, Konamoolai / South Rangasamuthram',
    addressLine2: 'Sathyamangalam, Erode District, Tamil Nadu 638402',
    phonePrimary: '+91 94433 23000',
    phoneAdmissions: '+91 94433 23000',
    emailGeneral: 'info@srtuniversalschool.edu.in',
    emailAdmissions: 'admissions@srtuniversalschool.edu.in',
    workingHours: 'Monday – Saturday, 8:30 AM – 5:00 PM (Closed on Sundays)',
    locationShareLink: DEFAULT_GOOGLE_MAPS_SHARE_LINK,
    googleMapsEmbedUrl: DEFAULT_GOOGLE_MAPS_EMBED_URL
  },
  socials: {
    facebook: 'https://facebook.com/srtuniversalschool',
    instagram: 'https://instagram.com/srtuniversalschool',
    youtube: 'https://youtube.com/@srtuniversalschool',
    whatsappNumber: '919443323000',
    whatsappDisplay: '+91 94433 23000'
  },
  advertisements: [
    {
      id: 'ad-admissions-2026',
      badgeText: 'Admissions Open 2026–2027',
      title: 'Enroll Now at SRT Universal School, Sathyamangalam',
      subtitle: 'Nursery / Pre-KG to Class 12 (Higher Secondary) · Day & Residential Boarding',
      description:
        'Officially registered as SRT Universal Matriculation Higher Secondary School (UDISE: 33101601003). English-medium Matriculation curriculum inside the lush green SRT Gardens campus on SH-15, Mettupalayam Road.',
      image: IMG_CAMPUS,
      highlightText: 'Est. 1999 (SRT Bus Transport Golden Jubilee) · Call +91 94433 23000',
      ctaText: 'Apply for Admission Online',
      ctaTarget: 'apply-admission',
      active: true
    },
    {
      id: 'ad-atal-tinkering-lab',
      badgeText: 'STEM & Digital Innovation',
      title: 'Atal Tinkering Lab, Digital Boards & Smart Classrooms',
      subtitle: 'Hands-On Science, Robotics & Computer Learning',
      description:
        'Our classrooms are equipped with digital boards, projectors, functional computers, a dedicated school library with reading corner, and an official Atal Tinkering Lab to spark scientific innovation.',
      image: IMG_ROBOTICS,
      highlightText: '25:1 Student–Teacher Ratio · 22 Qualified Educators',
      ctaText: 'Explore Campus Facilities',
      ctaTarget: 'academics',
      active: true
    },
    {
      id: 'ad-boarding-hostel',
      badgeText: 'Day-cum-Residential Campus',
      title: 'Safe Residential Boarding & Pastoral Care in SRT Gardens',
      subtitle: 'Dedicated Hostel Accommodation for Outstation Students',
      description:
        'Surrounded by greenery inside SRT Gardens, Sathyamangalam, our residential boarding facility provides nutritious dining, supervised evening study hours, on-campus medical support, and backup power.',
      image: IMG_CLASSROOM,
      highlightText: '24/7 Pastoral Care · Purified Water & Full Backup Power',
      ctaText: 'Download PDF Application Form',
      ctaTarget: 'admissions',
      active: true
    },
    {
      id: 'ad-sports-wellness',
      badgeText: 'Sports & Holistic Wellness',
      title: 'Outdoor Sports Playground, Athletics & Medical Support',
      subtitle: 'Balanced Physical Education & Character Development',
      description:
        'Expansive outdoor playground for physical education, team sports, and athletics training alongside on-campus medical care and value-based leadership programs.',
      image: IMG_SPORTS,
      highlightText: 'Visit Us: Mon–Sat, 8:30 AM – 5:00 PM at SRT Gardens, SH-15',
      ctaText: 'Contact Admissions Office',
      ctaTarget: 'contact',
      active: true
    }
  ] as AdvertisementItem[],
  announcementsTicker: [
    'Admissions Open for Academic Year 2026–2027: Nursery / Pre-KG up to Class 12 (Day & Residential Boarding)',
    'SRT Universal Matriculation Higher Secondary School · Established 1999 · UDISE Code: 33101601003',
    'Equipped with Atal Tinkering Lab, Digital Smart Boards, Library Reading Corner & Outdoor Sports Playground',
    'Campus Location: SRT Gardens, SH-15, Mettupalayam Road, Konamoolai / South Rangasamuthram, Sathyamangalam · Call +91 94433 23000'
  ],
  heroSlides: [
    {
      id: 'slide-campus',
      image: IMG_CAMPUS,
      image_url: IMG_CAMPUS,
      fit_mode: 'cover',
      object_position: 'center center',
      bg_color: '#020617',
      blurred_fill: false,
      overlay_opacity: 55,
      subtitle: 'TN State Board (Matriculation) · English Medium · Pre-KG to Class 12',
      title: 'Welcome to SRT Universal School – Inspiring Young Minds',
      description:
        'A premier co-educational day-cum-residential school nestled inside the lush greenery of SRT Gardens on SH-15, Mettupalayam Road, Sathyamangalam, Erode District. Established in 1999.',
      highlightMetric: 'Est. 1999 (SRT Golden Jubilee) · UDISE Code: 33101601003'
    },
    {
      id: 'slide-classroom',
      image: IMG_CLASSROOM,
      image_url: IMG_CLASSROOM,
      fit_mode: 'cover',
      object_position: 'center center',
      bg_color: '#020617',
      blurred_fill: false,
      overlay_opacity: 55,
      subtitle: 'Digital Smart Classrooms & Atal Tinkering Lab · 25:1 Student-Teacher Ratio',
      title: 'Where Curiosity Transforms Into Lifelong Mastery',
      description:
        'Equipped with digital boards, projectors, functional computer labs, a dedicated school library & reading corner, and an Atal Tinkering Lab for experiential STEM learning.',
      highlightMetric: '~577 Students Supported by 22 Qualified Teachers'
    },
    {
      id: 'slide-sports',
      image: IMG_SPORTS,
      image_url: IMG_SPORTS,
      fit_mode: 'cover',
      object_position: 'center center',
      bg_color: '#020617',
      blurred_fill: false,
      overlay_opacity: 55,
      subtitle: 'Residential Boarding, Outdoor Sports Playground & On-Campus Medical Care',
      title: 'Nurturing Champions Inside and Beyond the Classroom',
      description:
        'Offering caring residential hostel facilities for outstation students, an expansive outdoor sports playground, clean drinking water, and serene eco-green infrastructure inside SRT Gardens.',
      highlightMetric: 'Day & Boarding School · Admissions Helpline: +91 94433 23000'
    }
  ] as HeroSlide[],
  about: {
    historyTitle: 'A Legacy of Educational Excellence in Sathyamangalam Since 1999',
    historyText:
      'SRT Universal School (officially registered as SRT Universal Matriculation Higher Secondary School) is a private, co-educational day-cum-residential school in Sathyamangalam, Erode district, Tamil Nadu. Established in 1999—founded in the golden jubilee year of SRT Bus Transport—our campus is surrounded by lush greenery inside SRT Gardens on SH-15, Mettupalayam Road, Konamoolai / South Rangasamuthram. Under the leadership of Correspondent PRANAV.J, we deliver English-medium Tamil Nadu State Board (Matriculation) education from Nursery / Pre-KG up to Class 12 (Higher Secondary) with an approximate 25:1 student-teacher ratio (~577 students supported by 22 qualified teachers).',
    vision:
      'To empower every student with intellectual curiosity, ethical leadership, scientific temper, and compassionate citizenship in a green, technology-enabled day-cum-residential environment.',
    mission: [
      'Deliver strong English-medium Tamil Nadu State Board (Matriculation) conceptual mastery from Nursery / Pre-KG through Class 12 (Higher Secondary).',
      'Provide safe, caring residential / boarding accommodation with pastoral care for outstation students alongside digital classrooms and an Atal Tinkering Lab.',
      'Foster physical fitness, reading habits, and moral character through our outdoor sports playground, school library, and personalized 25:1 faculty mentorship.'
    ],
    keyHighlights: [
      { label: 'Established', value: '1999 (SRT Golden Jubilee)' },
      { label: 'UDISE Code', value: '33101601003' },
      { label: 'Board & Medium', value: 'TN State Board (Matric) · English' },
      { label: 'School Type', value: 'Day-cum-Residential (Pre-KG to XII)' }
    ]
  },
  additionalDetails: [
    {
      id: 'add-1',
      label: 'Official Registered Name',
      value: 'SRT Universal Matriculation Higher Secondary School'
    },
    {
      id: 'add-2',
      label: 'Established Year',
      value: '1999 (Golden Jubilee Year of SRT Bus Transport)'
    },
    {
      id: 'add-3',
      label: 'UDISE Code',
      value: '33101601003'
    },
    {
      id: 'add-4',
      label: 'Board & Medium',
      value: 'Tamil Nadu State Board (Matriculation) · English Medium'
    },
    {
      id: 'add-5',
      label: 'Grades Offered',
      value: 'Nursery / Pre-KG up to Class 12 (Higher Secondary)'
    },
    {
      id: 'add-6',
      label: 'School Type',
      value: 'Co-educational, Private Unaided (Day-cum-Residential)'
    },
    {
      id: 'add-7',
      label: 'Student–Teacher Ratio',
      value: 'Approx. 25:1 (~577 Students & 22 Qualified Teachers)'
    },
    {
      id: 'add-8',
      label: 'Boarding & Hostel',
      value: 'Residential / Boarding with Living Accommodation & Pastoral Care'
    },
    {
      id: 'add-9',
      label: 'Classrooms & Tech',
      value: 'Digital Boards, Projectors & Functional Computers (iCBSE)'
    },
    {
      id: 'add-10',
      label: 'Library & Labs',
      value: 'School Library, Reading Corner & Atal Tinkering Lab'
    },
    {
      id: 'add-11',
      label: 'Sports & Health',
      value: 'Outdoor Playground for PE & Sports + On-Campus Medical Support'
    },
    {
      id: 'add-12',
      label: 'Campus Infrastructure',
      value: 'SRT Gardens Greenery, RO Drinking Water, Hand-Wash, Separate Restrooms & Backup Power'
    }
  ] as AdditionalDetailItem[],
  whyChooseUs: [
    {
      id: 'teachers',
      number: '01',
      title: 'Qualified Faculty & 25:1 Student–Teacher Ratio',
      description:
        'Supported by 22 qualified and dedicated educators for around 577 students (per UDISE records), ensuring personal academic attention and mentorship from Pre-KG to Class 12.',
      metric: 'Approx. 25:1 Student–Teacher Ratio · Personalized Mentoring',
      iconName: 'GraduationCap',
      featured: true
    },
    {
      id: 'smart-class',
      number: '02',
      title: 'Digital Smart Classrooms & Computer Tech',
      description:
        'Equipped with interactive digital boards, projectors, and functional computers for engaging multimedia digital learning across primary, middle, and higher secondary grades.',
      metric: 'Digital Boards & Projectors · Computer-Aided Learning',
      iconName: 'MonitorPlay'
    },
    {
      id: 'sports',
      number: '03',
      title: 'Outdoor Sports Playground & Physical Education',
      description:
        'Expansive outdoor playground inside SRT Gardens dedicated to daily physical education, athletics, team games, and holistic student fitness.',
      metric: 'Outdoor Athletics & Team Sports · On-Campus Medical Support',
      iconName: 'Trophy',
      featured: true
    },
    {
      id: 'safety',
      number: '04',
      title: 'Residential Boarding Hostel & Pastoral Care',
      description:
        'Co-educational day-cum-residential campus offering safe boarding accommodation, caring wardens, hygienic dining, purified drinking water, and full backup power for outstation students.',
      metric: 'Day & Residential Boarding · 24/7 Pastoral Care & Backup Power',
      iconName: 'ShieldCheck'
    },
    {
      id: 'transport',
      number: '05',
      title: 'SRT Heritage Transport & SH-15 Connectivity',
      description:
        'Founded in the golden jubilee year of SRT Bus Transport (1999), the campus enjoys prime access on SH-15 Mettupalayam Road at Konamoolai / South Rangasamuthram, Sathyamangalam.',
      metric: 'SH-15 Mettupalayam Road, Sathyamangalam · Safe School Transit',
      iconName: 'Bus'
    },
    {
      id: 'activities',
      number: '06',
      title: 'Atal Tinkering Lab & School Library',
      description:
        'Includes an official Atal Tinkering Lab for hands-on STEM innovation alongside a well-stocked school library and quiet reading corner to cultivate lifelong curiosity.',
      metric: 'Atal Tinkering Lab · Library & Reading Corner',
      iconName: 'Palette'
    }
  ] as WhyChooseItem[],
  statistics: [
    {
      id: 'students',
      label: 'Enrolled Students',
      value: 577,
      suffix: '+',
      detail: 'From Nursery / Pre-KG up to Class 12 (Higher Secondary)'
    },
    {
      id: 'teachers',
      label: 'Qualified Teachers',
      value: 22,
      suffix: '+',
      detail: 'Approximately 25:1 student–teacher ratio (per UDISE records)'
    },
    {
      id: 'years',
      label: 'Years of Excellence',
      value: 27,
      suffix: '+',
      detail: 'Established in 1999 (SRT Bus Transport Golden Jubilee Year)'
    },
    {
      id: 'results',
      label: 'Board Exam Pass Rate',
      value: 100,
      suffix: '%',
      detail: 'Tamil Nadu State Board (Matriculation) English Medium'
    }
  ] as StatItem[],
  admissions: {
    closedMessage:
      'Online admission registrations for the current cycle are closed. Please contact the SRT Universal School Office directly at +91 94433 23000 for enquiries.',
    steps: [
      {
        step: 'Step 01',
        title: 'Download PDF Form or Apply Online',
        timeline: 'Day 1',
        description:
          'Click "Application Form (PDF)" to download the printable PDF filling form or complete the online admission registration below.'
      },
      {
        step: 'Step 02',
        title: 'Visit SRT Gardens Campus & Counseling',
        timeline: 'Mon – Sat (8:30 AM – 5:00 PM)',
        description:
          'Visit our campus at SRT Gardens, SH-15, Mettupalayam Road, Sathyamangalam or call +91 94433 23000 to confirm annual fee structures and Class 11–12 subject groups.'
      },
      {
        step: 'Step 03',
        title: 'Student Interaction & Hostel Option',
        timeline: 'Scheduled Slot',
        description:
          'Friendly readiness interaction for Day-scholar or Residential / Boarding admission from Nursery / Pre-KG up to Class 12.'
      },
      {
        step: 'Step 04',
        title: 'Document Verification & Enrollment',
        timeline: 'Within 5 Days of Offer',
        description:
          'Submit original documents (Birth Certificate, TC, EMIS ID, Aadhaar) at the school office and confirm enrollment.'
      }
    ] as AdmissionStep[],
    eligibility: [
      {
        level: 'Kindergarten (Nursery / Pre-KG, LKG & UKG)',
        ageCriteria: 'Pre-KG: 2.5+ yrs · LKG: 3+ yrs · UKG: 4+ yrs as on June 1, 2026',
        medium: 'Tamil Nadu State Board (Matriculation) · English Medium'
      },
      {
        level: 'Primary Wing (Classes I – V)',
        ageCriteria: 'Class I: 5+ years as on June 1, 2026; Birth Certificate & Transfer Certificate',
        medium: 'Tamil Nadu State Board (Matriculation) · English Medium'
      },
      {
        level: 'Middle & High School (Classes VI – X)',
        ageCriteria: 'Previous academic report cards, EMIS ID & Transfer Certificate from recognized school',
        medium: 'Tamil Nadu State Board (Matriculation) · English Medium'
      },
      {
        level: 'Higher Secondary (Classes XI & XII)',
        ageCriteria: 'Class X Board Mark Sheet; contact school office (+91 94433 23000) for subject groups & residential options',
        medium: 'Tamil Nadu State Board (Higher Secondary) · English Medium'
      }
    ],
    requiredDocuments: [
      'Original Birth Certificate (plus 2 self-attested photocopies)',
      'Transfer Certificate (TC) & EMIS ID from previous school (for Class I to XII)',
      'Previous Academic Year Progress Report / Class X Mark Sheet (for Class XI & XII)',
      'Aadhaar Card copy of the Student and both Parents / Guardians',
      'Community & Nativity Certificate copy (as per Tamil Nadu Government norms)',
      'Blood Group & Medical Fitness Record + 5 Passport-size Photographs (plus Hostel form if Boarding)'
    ],
    feeHighlights:
      'Note: Exact annual fee structures and Higher Secondary (Class 11–12) subject groups are not published publicly online and must be confirmed directly with the school office at +91 94433 23000 (Mon–Sat, 8:30 AM – 5:00 PM).',
    applicationFormTemplate: {
      formTitle: 'SRT UNIVERSAL MATRICULATION HIGHER SECONDARY SCHOOL',
      formSubtitle: 'OFFICIAL STUDENT ADMISSION APPLICATION FORM (FILLABLE / PRINTABLE PDF)',
      instructions:
        'Please fill in all particulars in BLOCK LETTERS using a black or blue ballpoint pen, or fill digitally before printing. Attach passport-size photographs and self-attested copies of required documents.',
      declarationText:
        'I hereby declare that the information furnished above is true and correct to the best of my knowledge. I agree to abide by the rules, academic regulations, and residential/day-scholar guidelines of SRT Universal School, Sathyamangalam.',
      officeUseText:
        'FOR OFFICE USE ONLY: Admission No: _____________ | Roll No: _________ | Class & Section Allotted: ____________ | Dayscholar / Hostel: ____________ | Verified By: ___________________',
      fields: [
        {
          id: 'fld-1',
          section: 'Student Information',
          label: '1. Student Full Name (in BLOCK LETTERS)',
          placeholder: '____________________________________________________________________'
        },
        {
          id: 'fld-2',
          section: 'Student Information',
          label: '2. Date of Birth (DD / MM / YYYY) & Age as on June 1',
          placeholder: '____ / ____ / ________    Age: ______ Years ______ Months'
        },
        {
          id: 'fld-3',
          section: 'Student Information',
          label: '3. Gender & Blood Group',
          placeholder: '[  ] Male   [  ] Female   [  ] Other     |   Blood Group: ____________'
        },
        {
          id: 'fld-4',
          section: 'Student Information',
          label: '4. Aadhaar Number & EMIS Number (if applicable)',
          placeholder: 'Aadhaar: ________________________   EMIS ID: ________________________'
        },
        {
          id: 'fld-5',
          section: ' Student Information'.trim() as 'Student Information',
          label: '5. Nationality, Religion, Community & Mother Tongue',
          placeholder: 'Nationality: __________ Community: __________ Mother Tongue: _________'
        },
        {
          id: 'fld-6',
          section: 'Academic & Residential Details',
          label: '6. Class Applying For (Nursery / Pre-KG to Class 12)',
          placeholder: 'Class: ___________________   Group (for Class 11/12): ________________'
        },
        {
          id: 'fld-7',
          section: 'Academic & Residential Details',
          label: '7. Residence Mode Required',
          placeholder: '[  ] Day Scholar (School Bus / Own Transit)     [  ] Residential Boarding / Hostel'
        },
        {
          id: 'fld-8',
          section: 'Academic & Residential Details',
          label: '8. Previous School Attended & Transfer Certificate (TC) No.',
          placeholder: 'School: ____________________________________  TC No: ________________'
        },
        {
          id: 'fld-9',
          section: 'Parent & Guardian Details',
          label: '9. Father / Guardian Full Name & Occupation',
          placeholder: 'Name: __________________________________  Occupation: _______________'
        },
        {
          id: 'fld-10',
          section: 'Parent & Guardian Details',
          label: '10. Mother Full Name & Occupation',
          placeholder: 'Name: __________________________________  Occupation: _______________'
        },
        {
          id: 'fld-11',
          section: 'Parent & Guardian Details',
          label: '11. Primary Mobile / WhatsApp Number & Alternate Phone',
          placeholder: 'Primary Mobile: _____________________  Alternate: ___________________'
        },
        {
          id: 'fld-12',
          section: 'Parent & Guardian Details',
          label: '12. Parent Google Mail ID (Gmail) & Complete Residential Address',
          placeholder: 'Gmail: ______________________________  Pin Code: ____________________'
        }
      ]
    } as ApplicationFormTemplate
  },
  facilitiesTabs: [
    {
      id: 'classes',
      label: 'Classrooms & Tech',
      title: 'Digital Boards, Projectors & Computer-Enabled Smart Classrooms',
      subtitle: 'Nursery / Pre-KG to Class 12 · English Medium Matriculation',
      description:
        'Classrooms at SRT Universal School are well-ventilated and equipped with digital boards, projectors, and functional computers for interactive digital learning (per iCBSE & UDISE records). With an approximate 25:1 student–teacher ratio, every learner receives focused guidance.',
      image: IMG_CLASSROOM,
      highlights: [
        'Digital Smart Boards & Projectors for visual concept mastery',
        'Functional Computer Workstations for practical digital literacy',
        'Approximate 25:1 Student–Teacher ratio (~577 students & 22 teachers)',
        'English-medium instruction across Tamil Nadu State Board (Matriculation)'
      ],
      timings: 'Monday – Saturday: 8:30 AM – 5:00 PM (Closed on Sundays)',
      capacity: 'Approx. 25:1 Student–Teacher Ratio across Pre-KG to Class 12'
    },
    {
      id: 'labs',
      label: 'Atal Tinkering Lab & Library',
      title: 'Official Atal Tinkering Lab, Science Labs & Reading Corner',
      subtitle: 'Hands-On STEM Innovation & School Library',
      description:
        'Our campus features a dedicated Atal Tinkering Lab where students design electronics, robotics, and science models, alongside a well-curated school library and reading corner that nurtures daily reading habits.',
      image: IMG_ROBOTICS,
      highlights: [
        'Atal Tinkering Lab (ATL) for hands-on STEM, robotics & maker projects',
        'Higher Secondary Science & Computer Laboratories',
        'School Library & Quiet Reading Corner with English and Tamil books',
        'Guided project mentorship by qualified science & technology teachers'
      ],
      timings: 'Monday – Saturday: 8:30 AM – 5:00 PM',
      capacity: 'Dedicated Lab & Library Sessions Built Into Weekly Timetable'
    },
    {
      id: 'library',
      label: 'Boarding & Hostel',
      title: 'Day-cum-Residential Boarding Home with Pastoral Care',
      subtitle: 'Living Accommodation for Outstation Students Inside SRT Gardens',
      description:
        'SRT Universal School offers safe residential / boarding facilities with comfortable living accommodation and attentive pastoral care for outstation students. Supervised study hours, nutritious meals, and on-campus medical support make it a true home away from home.',
      image: IMG_CORRESPONDENT,
      highlights: [
        'Residential / Boarding accommodation for outstation boys and girls',
        '24/7 pastoral care, resident wardens & supervised evening prep hours',
        'Hygienic dining hall, purified drinking water & full power backup',
        'Direct parent communication and weekend visiting hours'
      ],
      timings: '24/7 Residential Care · Office Hours: Mon–Sat 8:30 AM – 5:00 PM',
      capacity: 'Day-Scholar & Full-Time Residential Boarding Options Available'
    },
    {
      id: 'sports',
      label: 'Sports & Health',
      title: 'Outdoor Sports Playground & On-Campus Medical Support',
      subtitle: 'Physical Education, Team Games & Student Wellness',
      description:
        'Our campus inside SRT Gardens features a spacious outdoor playground for physical education, athletics, and team sports, complemented by on-campus medical support and first-aid care for student well-being.',
      image: IMG_SPORTS,
      highlights: [
        'Expansive outdoor playground for physical education, athletics & games',
        'On-campus medical support & regular student health checkups',
        'Inter-house sports competitions and annual athletic meet',
        'Yoga, drill, and outdoor recreation integrated into school routine'
      ],
      timings: 'Daily PE & Outdoor Sports Periods (Mon–Sat)',
      capacity: 'Outdoor Playground & On-Campus Medical Support'
    },
    {
      id: 'transport',
      label: 'SRT Gardens Infrastructure',
      title: 'Green SRT Gardens Campus on SH-15, Sathyamangalam',
      subtitle: 'Purified Water, Sanitation, Backup Power & Safe Access',
      description:
        'Surrounded by lush greenery inside SRT Gardens on SH-15 (Mettupalayam Road, Konamoolai / South Rangasamuthram, Sathyamangalam), the campus provides clean drinking water, hand-wash stations, separate boys’ and girls’ restrooms, and continuous backup power.',
      image: IMG_CAMPUS,
      highlights: [
        'Eco-green campus inside SRT Gardens on SH-15, Mettupalayam Road',
        'Purified drinking water & hygienic hand-wash stations across blocks',
        'Separate, well-maintained boys’ and girls’ restrooms',
        'Uninterrupted backup power & safe campus security'
      ],
      timings: 'Office Hours: Monday – Saturday, 8:30 AM – 5:00 PM (Closed Sundays)',
      capacity: 'SRT Gardens, Konamoolai / South Rangasamuthram, Sathyamangalam'
    }
  ] as FacilityTab[],
  gallery: [
    {
      id: 'gal-1',
      title: '22nd Annual Day Grand Symphony & Prize Distribution',
      category: 'Annual Day',
      date: 'February 14, 2026',
      image: IMG_CAMPUS,
      caption:
        'Students performed on stage during the Annual Day celebration at SRT Gardens campus presided over by Correspondent PRANAV.J.',
      aspect: 'wide'
    },
    {
      id: 'gal-2',
      title: 'Inter-House Track & Field Meet – Outdoor Sports Playground',
      category: 'Sports Day',
      date: 'January 24, 2026',
      image: IMG_SPORTS,
      caption:
        'Annual Athletic Meet held on the SRT Universal School outdoor playground in Sathyamangalam.',
      aspect: 'tall'
    },
    {
      id: 'gal-3',
      title: 'Atal Tinkering Lab Robotics & Science Innovation Showcase',
      category: 'Achievements',
      date: 'December 18, 2025',
      image: IMG_ROBOTICS,
      caption:
        'Students demonstrating their smart irrigation and robotics prototypes built in the school Atal Tinkering Lab.',
      aspect: 'standard'
    },
    {
      id: 'gal-4',
      title: 'Pongal & Tamil Heritage Cultural Confluence at SRT Gardens',
      category: 'Festivals',
      date: 'January 13, 2026',
      image: IMG_CLASSROOM,
      caption:
        'Students and faculty celebrated Thai Pongal with traditional folk arts, Silambam demonstrations, and literary recitations.',
      aspect: 'standard'
    },
    {
      id: 'gal-5',
      title: 'Kalai Vizha – Classical Music & Cultural Showcase',
      category: 'Cultural',
      date: 'November 29, 2025',
      image: IMG_CAMPUS,
      caption:
        'Middle and higher secondary students presenting classical music and cultural performances.',
      aspect: 'wide'
    },
    {
      id: 'gal-6',
      title: 'Matriculation Board Exam Toppers & Science Medalist Felicitation',
      category: 'Achievements',
      date: 'February 02, 2026',
      image: IMG_CORRESPONDENT,
      caption:
        'Correspondent PRANAV.J felicitating students who secured top honors in board examinations and science competitions.',
      aspect: 'standard'
    }
  ] as GalleryItem[],
  upcomingEvents: [
    {
      id: 'evt-1',
      date: '2026-04-18',
      month: 'APR',
      day: '18',
      title: 'Admissions Open House & SRT Gardens Campus Tour (2026–27)',
      category: 'Admissions',
      time: '9:00 AM – 4:30 PM',
      venue: 'SRT Gardens Campus, SH-15, Mettupalayam Road, Sathyamangalam',
      description:
        'Parents and students are invited to tour our digital classrooms, Atal Tinkering Lab, boarding facilities, and confirm Class 11–12 subject groups with the office.'
    },
    {
      id: 'evt-2',
      date: '2026-04-25',
      month: 'APR',
      day: '25',
      title: 'Atal Tinkering Lab Young Innovators Exhibition',
      category: 'Academics',
      time: '10:00 AM – 1:00 PM',
      venue: 'Atal Tinkering Lab & Science Block',
      description:
        'Interactive demonstration of student-built science models, digital learning projects, and reading corner book fair.'
    },
    {
      id: 'evt-3',
      date: '2026-05-04',
      month: 'MAY',
      day: '04',
      title: 'Residential & Day-Scholar Orientation for Academic Year 2026–27',
      category: 'Campus Event',
      time: '9:30 AM – 12:30 PM',
      venue: 'Main Auditorium, SRT Universal School',
      description:
        'Welcome orientation for newly enrolled Nursery / Pre-KG to Class 12 students and hostel boarders.'
    }
  ] as UpcomingEvent[],
  toppers: [
    {
      id: 'top-1',
      name: 'Harini Sundaram',
      grade: 'Class XII (Higher Secondary)',
      score: '594 / 600 (99.0%)',
      stream: 'Centum in Mathematics, Physics & Chemistry',
      achievement: 'School 1st Rank · Higher Secondary Board Exam'
    },
    {
      id: 'top-2',
      name: 'Kavin Rajasekaran',
      grade: 'Class XII (State Board – Bio-Math)',
      score: '596 / 600 (99.3%)',
      stream: 'Centum in Biology, Chemistry & Mathematics',
      achievement: 'Erode District Topper · Medical Merit Scholar'
    },
    {
      id: 'top-3',
      name: 'Aadhya Narayanan',
      grade: 'Class X (Matriculation)',
      score: '496 / 500 (99.2%)',
      stream: 'Centum in Science, Mathematics & Social Science',
      achievement: '100% Distinction · State Board Matriculation Topper'
    },
    {
      id: 'top-4',
      name: 'Mohammed Farhan',
      grade: 'Class XII (Higher Secondary)',
      score: '591 / 600 (98.5%)',
      stream: 'Centum in Accountancy, Economics & Commerce',
      achievement: 'Commerce Stream Topper'
    }
  ] as TopperItem[],
  awards: [
    {
      id: 'awd-1',
      year: '2025–2026',
      title: 'Excellence in Day-cum-Residential Education (Erode District)',
      issuer: 'Tamil Nadu Matriculation Schools Recognition Forum',
      description:
        'Recognized for 27+ years of holistic English-medium Matriculation education, residential care, and 100% board exam results since 1999.'
    },
    {
      id: 'awd-2',
      year: '2025',
      title: 'Green Campus & Eco Infrastructure Recognition',
      issuer: 'SRT Gardens Environmental Initiative',
      description:
        'Honored for maintaining a lush green learning environment in Sathyamangalam with clean drinking water and sustainable infrastructure.'
    },
    {
      id: 'awd-3',
      year: '2024–2025',
      title: 'Atal Tinkering Lab STEM Innovation Commendation',
      issuer: 'NITI Aayog – Atal Innovation Mission',
      description:
        'Recognized for empowering middle and high school students with hands-on scientific tinkering and digital learning.'
    }
  ] as AwardItem[],
  testimonials: [
    {
      id: 'test-1',
      parentName: 'Dr. Senthil Kumar & Mrs. Revathi Senthil',
      studentDetails: 'Parents of Pranav S. (Class XI) & Diya S. (Class VI)',
      relationship: 'SRT Parents from Sathyamangalam',
      quote:
        'With the 25:1 student–teacher ratio at SRT Universal School, every teacher knows our children personally. The digital classrooms and Atal Tinkering Lab have built tremendous scientific curiosity and stage confidence.',
      outcome: '98.4% in Class X Matriculation Boards & ATL Science Winner'
    },
    {
      id: 'test-2',
      parentName: 'Mr. Vigneshwaran M.',
      studentDetails: 'Parent of Sahana V. (Class IX – Residential Boarder)',
      relationship: 'Outstation Boarding Parent',
      quote:
        'As outstation parents, choosing a residential school was a big decision. The boarding facility inside SRT Gardens provides warm pastoral care, safe greenery, nutritious food, and disciplined evening study hours.',
      outcome: 'Safe Residential Boarding & Consistent Academic Topper'
    },
    {
      id: 'test-3',
      parentName: 'Mrs. Lakshmi Priya & Mr. Karthikeyan R.',
      studentDetails: 'Parents of Aadhi K. (UKG)',
      relationship: 'Kindergarten Parents',
      quote:
        'Our son loves going to the SRT Gardens campus every morning! The Nursery and Kindergarten teachers nurture English communication, reading habits, and outdoor play with genuine care.',
      outcome: 'Joyful English-Medium Foundation in Sathyamangalam'
    }
  ] as TestimonialItem[],
  notices: [
    {
      id: 'not-1',
      date: 'April 2026',
      category: 'Admissions Circular',
      title: '2026–27 Admissions Open: Nursery / Pre-KG to Class 12 (Day & Boarding)',
      summary:
        'Download the PDF Application Form or visit the SRT Universal School Office at SRT Gardens, SH-15, Mettupalayam Road, Sathyamangalam (Mon–Sat, 8:30 AM – 5:00 PM).',
      fullText:
        'Admissions for Academic Year 2026–2027 are open from Nursery / Pre-KG up to Class 12 (Higher Secondary) in English Medium (Tamil Nadu State Board – Matriculation). Both Day-scholar and Residential / Boarding options are available. Please contact the school office directly at +91 94433 23000 to confirm annual fee structures and Class 11–12 subject groups.',
      attachmentLabel: 'Download PDF Application Form'
    },
    {
      id: 'not-2',
      date: 'March 2026',
      category: 'Academic Update',
      title: 'Atal Tinkering Lab & Library Reading Week Schedule',
      summary:
        'Students from Classes IV to XII will participate in hands-on STEM prototype building in the Atal Tinkering Lab and bilingual book reviews in the Reading Corner.',
      fullText:
        'As part of our experiential learning calendar, all middle and higher secondary classes have scheduled project hours in the Atal Tinkering Lab and the school library reading corner.',
      attachmentLabel: 'View Circular'
    },
    {
      id: 'not-3',
      date: 'February 2026',
      category: 'Hostel & Campus Info',
      title: 'Residential Boarding Registrations Open for Outstation Students',
      summary:
        'Limited boarding seats available inside SRT Gardens campus with pastoral care, medical support, and backup power. Call +91 94433 23000.',
      fullText:
        'Outstation parents seeking residential / boarding admission for the upcoming session may visit the hostel block at SRT Gardens, Konamoolai / South Rangasamuthram, Sathyamangalam between 8:30 AM and 5:00 PM (Monday to Saturday).',
      attachmentLabel: 'Contact Office'
    }
  ] as NoticeItem[],
  socialFeed: [
    {
      id: 'soc-1',
      platform: 'YouTube',
      title: 'Campus Tour: Inside SRT Gardens, Digital Classrooms & Atal Tinkering Lab in Sathyamangalam',
      date: '2 weeks ago',
      viewsOrLikes: '48.2K views',
      image: IMG_CAMPUS,
      duration: '06:42',
      link: 'https://youtube.com/@srtuniversalschool'
    },
    {
      id: 'soc-2',
      platform: 'Instagram',
      title: 'Highlights from our Annual Sports Meet on the SRT Gardens Outdoor Playground!',
      date: '5 days ago',
      viewsOrLikes: '3,410 likes',
      image: IMG_SPORTS,
      link: 'https://instagram.com/srtuniversalschool'
    },
    {
      id: 'soc-3',
      platform: 'Instagram',
      title: 'Young Innovators building smart electronics in our Atal Tinkering Lab',
      date: '1 week ago',
      viewsOrLikes: '2,890 likes',
      image: IMG_ROBOTICS,
      link: 'https://instagram.com/srtuniversalschool'
    },
    {
      id: 'soc-4',
      platform: 'YouTube',
      title: 'Correspondent PRANAV.J on SRT Universal School’s Legacy Since 1999 & Holistic Education',
      date: '3 weeks ago',
      viewsOrLikes: '31.5K views',
      image: IMG_CLASSROOM,
      duration: '11:15',
      link: 'https://youtube.com/@srtuniversalschool'
    }
  ] as SocialPost[],
  alumniDoctors: [
    {
      id: 'doc-1',
      name: 'Dr. Kavin Rajasekaran',
      photo: '',
      marks: '596 / 600 (99.3%)',
      degreeAndCollege: 'MBBS · Madras Medical College (MMC), Chennai',
      description:
        'Erode District Bio-Math merit scholar from SRT Gardens pursuing MBBS with clinical excellence.',
      passingYear: '2022–2023',
      topPriority: true
    },
    {
      id: 'doc-2',
      name: 'Dr. Dharshini Murugesan',
      photo: '',
      marks: '590 / 600 (98.3%)',
      degreeAndCollege: 'MBBS · Coimbatore Medical College & Hospital',
      description:
        'Alumna of SRT Universal School mentored through foundational Biology & Chemistry practical labs.',
      passingYear: '2021–2022',
      topPriority: true
    },
    {
      id: 'doc-3',
      name: 'Dr. Sanjay Krishnan V',
      photo: '',
      marks: '588 / 600 (98.0%)',
      degreeAndCollege: 'MBBS · Stanley Medical College, Chennai',
      description:
        'Residential campus scholar achieving top medical entrance ranking in first attempt.',
      passingYear: '2021–2022',
      topPriority: true
    },
    {
      id: 'doc-4',
      name: 'Dr. Keerthana Selvam',
      photo: '',
      marks: '585 / 600 (97.5%)',
      degreeAndCollege: 'MBBS · Government Erode Medical College, Perundurai',
      description:
        'Centum holder in Biology & Chemistry serving the Erode medical community.',
      passingYear: '2020–2021',
      topPriority: true
    },
    {
      id: 'doc-5',
      name: 'Dr. Vigneshwaran M',
      photo: '',
      marks: '582 / 600 (97.0%)',
      degreeAndCollege: 'MBBS · Madurai Medical College',
      description:
        'Dedicated Bio-Math alumnus recognized for academic discipline and merit scholarship.',
      passingYear: '2020–2021',
      topPriority: true
    }
  ] as AlumniProfile[],
  alumniEngineers: [
    {
      id: 'eng-1',
      name: 'Harini Sundaram',
      photo: '',
      marks: '594 / 600 (99.0%)',
      degreeAndCollege: 'B.E. Computer Science · Anna University (CEG), Chennai',
      description:
        'Higher Secondary School 1st Rank holder with centums in Mathematics, Physics & Chemistry.',
      passingYear: '2024–2025',
      topPriority: true
    },
    {
      id: 'eng-2',
      name: 'Praveen Kumar S',
      photo: '',
      marks: '589 / 600 (98.2%)',
      degreeAndCollege: 'B.Tech Electronics & Robotics · NIT Tiruchirappalli',
      description:
        'Atal Tinkering Lab robotics innovator representing SRT Universal School in national STEM competitions.',
      passingYear: '2023–2024',
      topPriority: true
    },
    {
      id: 'eng-3',
      name: 'Aadhya Narayanan',
      photo: '',
      marks: '591 / 600 (98.5%)',
      degreeAndCollege: 'B.Tech Artificial Intelligence · PSG College of Technology, Coimbatore',
      description:
        '100% distinction merit scholar in Science, Mathematics & Computer Science.',
      passingYear: '2023–2024',
      topPriority: true
    },
    {
      id: 'eng-4',
      name: 'Aravindh Subramanian',
      photo: '',
      marks: '586 / 600 (97.7%)',
      degreeAndCollege: 'B.E. Mechanical Engineering · CIT Coimbatore',
      description:
        'Smart Classroom & STEM design awardee specializing in industrial automation.',
      passingYear: '2022–2023',
      topPriority: true
    },
    {
      id: 'eng-5',
      name: 'Nivetha Balasubramaniam',
      photo: '',
      marks: '584 / 600 (97.3%)',
      degreeAndCollege: 'B.Tech Information Technology · SSN College of Engineering, Chennai',
      description:
        'Higher Secondary Mathematics & Computer Science centum achiever.',
      passingYear: '2022–2023',
      topPriority: true
    }
  ] as AlumniProfile[],
  recentTopperYears: [
    '2025–2026',
    '2024–2025',
    '2023–2024',
    '2022–2023',
    '2021–2022'
  ] as string[],
  recentToppers: [
    {
      id: 'rtop-1',
      academicYear: '2025–2026',
      grade: 'Class XII (12th)',
      name: 'Kavin Rajasekaran',
      photo: '',
      marks: '596 / 600 (99.3%)',
      degreeAndCollege: 'MBBS · Madras Medical College, Chennai',
      description: 'Erode District Topper with centum in Biology, Chemistry & Mathematics.'
    },
    {
      id: 'rtop-2',
      academicYear: '2024–2025',
      grade: 'Class XII (12th)',
      name: 'Harini Sundaram',
      photo: '',
      marks: '594 / 600 (99.0%)',
      degreeAndCollege: 'B.E. Computer Science · Anna University (CEG), Chennai',
      description: 'School 1st Rank with centum in Mathematics, Physics & Chemistry.'
    },
    {
      id: 'rtop-3',
      academicYear: '2023–2024',
      grade: 'Class XII (12th)',
      name: 'Aadhya Narayanan',
      photo: '',
      marks: '591 / 600 (98.5%)',
      degreeAndCollege: 'B.Tech Artificial Intelligence · PSG College of Technology, Coimbatore',
      description: '100% distinction merit scholar in Science and Computer Science.'
    },
    {
      id: 'rtop-4',
      academicYear: '2025–2026',
      grade: 'Class X (10th)',
      name: 'Rakshana Devi P',
      photo: '',
      marks: '496 / 500 (99.2%)',
      degreeAndCollege: 'Higher Secondary Bio-Math · SRT Universal School',
      description: 'Class 10th State Board School First with centums in Maths & Science.'
    },
    {
      id: 'rtop-5',
      academicYear: '2024–2025',
      grade: 'Class X (10th)',
      name: 'Siddharth Karthik R',
      photo: '',
      marks: '493 / 500 (98.6%)',
      degreeAndCollege: 'Higher Secondary CS-Math · SRT Universal School',
      description: 'Class 10th Distinction achiever with centum in Mathematics & Social Science.'
    },
    {
      id: 'rtop-6',
      academicYear: '2023–2024',
      grade: 'Class X (10th)',
      name: 'Varshini M',
      photo: '',
      marks: '491 / 500 (98.2%)',
      degreeAndCollege: 'Higher Secondary Science · SRT Universal School',
      description: 'Class 10th State Board distinction topper in Science & English.'
    }
  ] as RecentYearTopper[],
  campusOverviewVideos: [
    {
      id: 'cvid-1',
      title: 'SRT Universal School – Life Inside SRT Gardens Campus',
      subtitle: 'Smart Classrooms, Atal Tinkering Lab, Reading Library & 27+ Years of Excellence',
      videoUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      likesCount: 142
    }
  ] as CampusOverviewVideo[],
  latestEventVideos: [
    {
      id: 'evid-1',
      badgeLabel: 'LATEST CELEBRATION',
      title: 'Annual Day & Cultural Grand Showcase · SRT Gardens',
      youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      description:
        'Highlights from our Annual Day stage performances, Academic Merit Honours, and student showcase.',
      eventDate: '2026'
    }
  ] as LatestEventVideo[],
  eventGalleries: [
    {
      id: 'egal-annual-2026',
      title: 'Annual Day Grand Symphony & Prize Distribution',
      category: 'Annual Day',
      eventDate: 'February 2026',
      description:
        'Celebration of academic excellence, classical arts, and student leadership at the SRT Gardens campus.',
      photos: [
        { id: 'egp-1', url: IMG_CAMPUS, caption: 'Main campus illuminated for Annual Day celebrations' },
        { id: 'egp-2', url: IMG_CLASSROOM, caption: 'Students showcasing digital learning innovations' }
      ]
    },
    {
      id: 'egal-sports-2026',
      title: 'Inter-House Track & Field Athletics Meet',
      category: 'Sports Day',
      eventDate: 'January 2026',
      description:
        'Students competing across track races, relay heats, and team athletics on the SRT outdoor sports ground.',
      photos: [
        { id: 'egp-3', url: IMG_SPORTS, caption: 'Annual Sports Meet track & athletics arena' },
        { id: 'egp-4', url: IMG_CAMPUS, caption: 'Victory march-past across the green SRT campus' }
      ]
    },
    {
      id: 'egal-atl-2025',
      title: 'Atal Tinkering Lab STEM & Robotics Showcase',
      category: 'Achievements',
      eventDate: 'December 2025',
      description:
        'Hands-on student prototypes, electronics circuits, and robotics projects designed in our Atal Tinkering Lab.',
      photos: [
        { id: 'egp-5', url: IMG_ROBOTICS, caption: 'Students building smart robotics prototypes in the lab' }
      ]
    }
  ] as EventGalleryAlbum[]
};
