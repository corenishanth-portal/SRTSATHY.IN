import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  Play,
  ExternalLink,
  MessageCircle,
  GraduationCap,
  Copy,
  Check,
  Lock,
  Heart,
  X
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import type { SocialPost } from '../data/schoolData';
import { ContactFormInput, validateContactForm } from '../utils/schoolUtils';
import {
  parseSocialLink,
  formatRelativeDaysFromIso,
  formatSocialLikes
} from '../utils/socialHighlights';
import { SafeImage } from './SafeImage';

interface ContactAndFooterProps {
  onOpenAdmin: () => void;
}

const INITIAL_CONTACT: ContactFormInput = {
  name: '',
  phone: '',
  email: '',
  subject: 'General / Campus Visit Enquiry',
  message: ''
};

export const ContactAndFooter: React.FC<ContactAndFooterProps> = ({ onOpenAdmin }) => {
  const { config, addEnquiry } = useSchoolConfig();
  const { contact, socials, socialFeed, permissions } = config;
  const [contactForm, setContactForm] = useState<ContactFormInput>(INITIAL_CONTACT);
  const [contactErrors, setContactErrors] = useState<
    Partial<Record<keyof ContactFormInput, string>>
  >({});
  const [contactSubmittedName, setContactSubmittedName] = useState<string | null>(null);
  const [contactSubmitError, setContactSubmitError] = useState<string | null>(null);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [copiedMapLink, setCopiedMapLink] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
  const [activeVideoPost, setActiveVideoPost] = useState<SocialPost | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleContactChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
    if (contactErrors[name as keyof ContactFormInput]) {
      setContactErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateContactForm(contactForm);
    if (!validation.valid) {
      setContactErrors(validation.errors);
      return;
    }

    setContactSubmitting(true);
    setContactSubmitError(null);
    const nowStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const { error } = await addEnquiry({
      referenceId: `SRT-MSG-${Date.now().toString().slice(-6)}`,
      studentName: contactForm.name.trim(),
      parentName: contactForm.name.trim(),
      phone: contactForm.phone.trim(),
      email: contactForm.email.trim(),
      classApplyingFor: contactForm.subject.trim() || 'General Enquiry',
      boardPreference: config.boardAndMedium,
      mediumPreference: 'Website Message',
      message: contactForm.message.trim(),
      submittedAt: nowStr
    });
    setContactSubmitting(false);

    if (error) {
      setContactSubmitError(`Could not save message to database: ${error}`);
      return;
    }

    setContactSubmittedName(contactForm.name);
    setContactErrors({});
    setContactForm(INITIAL_CONTACT);
  };

  const handleCopyLocation = () => {
    const linkToCopy = contact.locationShareLink || contact.googleMapsEmbedUrl;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(linkToCopy).catch(() => {});
    }
    setCopiedMapLink(true);
    setTimeout(() => setCopiedMapLink(false), 2000);
  };

  const normalizeSocialUrl = (rawUrl: string | undefined, fallback: string) => {
    const clean = (rawUrl || '').trim();
    if (!clean) return fallback;
    if (/^https?:\/\//i.test(clean)) return clean;
    return `https://${clean}`;
  };

  const facebookUrl = normalizeSocialUrl(socials.facebook, 'https://facebook.com');
  const instagramUrl = normalizeSocialUrl(socials.instagram, 'https://instagram.com');
  const youtubeUrl = normalizeSocialUrl(socials.youtube, 'https://youtube.com');
  const dialHref = `tel:${(contact.phonePrimary || contact.phoneAdmissions || '+919443323000').replace(/[^\d+]/g, '')}`;

  const whatsappUrl = `https://wa.me/${socials.whatsappNumber}?text=${encodeURIComponent(
    `Hello ${config.name} Admissions Desk, I would like to enquire about admissions for ${config.academicYear}.`
  )}`;

  return (
    <>
      {/* SECTION 10: CONTACT US & GOOGLE MAP */}
      <section
        id="contact"
        className="scroll-mt-16 py-8 sm:py-12 lg:py-14 w-full max-w-[100vw] overflow-x-hidden bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
          <div className="max-w-3xl space-y-3 min-w-0">
            <div className="text-xs font-semibold tracking-wider text-blue-800 dark:text-amber-400">
              {config.globalCms?.sectionCopy?.contactEyebrow || 'Get in Touch · Visit Our Campus'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight break-words">
              Contact {config.name}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 break-words">
              {config.globalCms?.sectionCopy?.contactSubtitle ||
                'Have questions about admissions, bus routes, or curriculum streams? Reach out to our administrative desk or visit our campus Monday through Saturday.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column: Address, Phone, Email, Hours & Map */}
            <div className="lg:col-span-6 space-y-6 min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-blue-900 dark:text-amber-400 font-semibold text-sm">
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span>Campus Address</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyLocation}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        {copiedMapLink ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                      <a
                        href={contact.locationShareLink || contact.googleMapsEmbedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-[11px] font-semibold transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Live Map</span>
                      </a>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                    {contact.addressLine1}, {contact.addressLine2}
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-amber-400 font-semibold text-sm">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Phone Numbers</span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1 break-words">
                    <div>Office: {contact.phonePrimary}</div>
                    <div>Admissions: {contact.phoneAdmissions}</div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-amber-400 font-semibold text-sm">
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>Official Email</span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1 break-all sm:break-words min-w-0">
                    <div>{contact.emailAdmissions}</div>
                    <div>{contact.emailGeneral}</div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
                  <div className="flex items-center gap-2 text-blue-900 dark:text-amber-400 font-semibold text-sm">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Working Hours</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                    {contact.workingHours}
                  </p>
                </div>
              </div>

              {/* Embedded Google Map + Live Location Action Bar */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-w-0">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Live Campus Location Map</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyLocation}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      {copiedMapLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Location Link</span>
                        </>
                      )}
                    </button>
                    <a
                      href={contact.locationShareLink || contact.googleMapsEmbedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Live Map</span>
                    </a>
                  </div>
                </div>
                <div className="h-64 sm:h-72 relative bg-slate-200 dark:bg-slate-950">
                  {isMounted && (
                    <iframe
                      key={contact.googleMapsEmbedUrl}
                      title="SRT School Campus Location Map"
                      src={contact.googleMapsEmbedUrl}
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Validated Contact Form */}
            <div className="lg:col-span-6">
              <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-blue-900 dark:text-amber-400">
                    Direct Message to Administration
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    Send Us a Message
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    Our front-office team responds to all parent and visitor messages within one working day.
                  </p>
                </div>

                {contactSubmitError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs sm:text-sm flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{contactSubmitError}</span>
                  </div>
                )}

                {contactSubmittedName && (
                  <div
                    role="status"
                    className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      Thank you, <strong>{contactSubmittedName}</strong>! Your message has been received by the {config.name} Front Desk. We will get back to you shortly.
                    </div>
                  </div>
                )}

                <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Your Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        value={contactForm.name}
                        onChange={handleContactChange}
                        placeholder="Full Name"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      {contactErrors.name && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{contactErrors.name}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        value={contactForm.phone}
                        onChange={handleContactChange}
                        placeholder="+91 98401 72500"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      {contactErrors.phone && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{contactErrors.phone}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        value={contactForm.email}
                        onChange={handleContactChange}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      {contactErrors.email && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{contactErrors.email}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                      >
                        Department / Subject
                      </label>
                      <select
                        id="contact-subject"
                        name="subject"
                        value={contactForm.subject}
                        onChange={handleContactChange}
                        className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="General / Campus Visit Enquiry">General / Campus Visit Enquiry</option>
                        <option value="Admissions & Scholarship Desk">Admissions & Scholarship Desk</option>
                        <option value="Transport & Bus Routes">Transport & Bus Routes</option>
                        <option value="Correspondent Office Appointment">Correspondent Office Appointment</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                    >
                      Your Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      value={contactForm.message}
                      onChange={handleContactChange}
                      placeholder="How can we help you today?"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    {contactErrors.message && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{contactErrors.message}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="w-full py-3 px-6 rounded-lg bg-blue-950 dark:bg-amber-500 hover:bg-blue-900 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{contactSubmitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 11: SOCIAL MEDIA FEED PREVIEW SECTION */}
      {permissions.showSocialFeed && (
        <section
          id="social-media"
          className="py-16 lg:py-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold tracking-wider text-blue-800 dark:text-amber-400">
                  @srtschool · Connected Campus Community
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Instagram & YouTube Campus Highlights
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-amber-500 hover:text-slate-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Follow on Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-amber-500 hover:text-slate-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Subscribe on YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {socialFeed.map((post) => {
                const parsed = parseSocialLink(post.link);
                const isLiked = Boolean(likedPosts[post.id]);
                const baseLikes = typeof post.likesCount === 'number' ? post.likesCount : undefined;
                const displayLikes =
                  baseLikes !== undefined
                    ? formatSocialLikes(baseLikes + (isLiked ? 1 : 0))
                    : isLiked
                      ? `${post.viewsOrLikes} (+1)`
                      : post.viewsOrLikes;
                const displayAge = formatRelativeDaysFromIso(post.pastedAt, post.date);
                const canEmbedVideo = parsed.platform === 'YouTube' && parsed.embedUrl !== post.link;

                return (
                  <div
                    key={post.id}
                    className="group rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 hover:border-blue-800/40 dark:hover:border-amber-500/40 transition-all flex flex-col justify-between"
                  >
                    <a
                      href={post.link || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (canEmbedVideo) {
                          e.preventDefault();
                          setActiveVideoPost(post);
                        }
                      }}
                      className="block relative h-48 bg-slate-900 overflow-hidden"
                    >
                      <SafeImage
                        src={post.image || parsed.thumbnailUrl || ''}
                        alt={`${post.title} – SRT Universal School, Sathyamangalam`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                      {(post.platform === 'YouTube' || parsed.kindLabel === 'Reel') && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-11 h-11 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>
                      )}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white font-medium">
                        <span>
                          {post.platform} · {parsed.kindLabel}
                        </span>
                        {post.duration && <span className="font-mono">{post.duration}</span>}
                      </div>
                    </a>

                    <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                      <a
                        href={post.link || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-900 dark:group-hover:text-amber-400 transition-colors"
                      >
                        {post.title}
                      </a>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setLikedPosts((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                            }
                            aria-label={`Like ${post.title}`}
                            className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer ${
                              isLiked
                                ? 'text-rose-500'
                                : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                            <span>{displayLikes}</span>
                          </button>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{displayAge}</span>
                        </div>
                        <a
                          href={post.link || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${post.platform} post`}
                          className="text-slate-400 hover:text-amber-500 shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {activeVideoPost && (
              <div
                className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setActiveVideoPost(null)}
              >
                <div
                  className="w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-4 py-3 flex items-center justify-between border-b border-slate-800">
                    <div className="text-sm font-bold text-white truncate pr-4">
                      {activeVideoPost.title}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={activeVideoPost.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-400"
                      >
                        <span>Open Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setActiveVideoPost(null)}
                        aria-label="Close video preview"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      src={parseSocialLink(activeVideoPost.link).embedUrl}
                      title={activeVideoPost.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 12: FOOTER */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
            {/* Brand & Correspondent Summary */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3 text-white font-display text-xl font-bold">
                <img
                  src={config.logo || '/assets/aistudio/srt_logo_0bf6b9de.jpg'}
                  alt={`${config.name} Official Logo`}
                  className="w-14 h-14 rounded-full object-contain bg-white border-2 border-amber-400/80 crisp-logo animate-logo-zoom-pulse shrink-0"
                />
                <span>{config.name}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {config.tagline}. Offering holistic K-12 education ({config.classesOffered}) across {config.boardAndMedium}.
              </p>
              <div className="text-xs text-slate-400 space-y-1 pt-1">
                <div>
                  <strong className="text-slate-200">Correspondent:</strong>{' '}
                  {config.correspondent.name}
                </div>
                <div>{config.affiliationCode}</div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-display text-sm font-bold text-white tracking-wide">
                {config.globalCms?.sectionCopy?.footerQuickLinksTitle || 'Quick Links'}
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-400">
                <li>
                  <a href="#about" className="hover:text-amber-400 transition-colors">
                    {config.globalCms?.navLabels?.about || 'About'}
                  </a>
                </li>
                <li>
                  <a href="#why-srt" className="hover:text-amber-400 transition-colors">
                    Why Choose {config.name}
                  </a>
                </li>
                <li>
                  <a href="#admissions" className="hover:text-amber-400 transition-colors">
                    {config.globalCms?.navLabels?.admissions || 'Admissions'} {config.academicYear}
                  </a>
                </li>
                <li>
                  <a href="#academics" className="hover:text-amber-400 transition-colors">
                    {config.globalCms?.navLabels?.academics || 'Academics'} &amp; Labs
                  </a>
                </li>
                <li>
                  <a href="#gallery" className="hover:text-amber-400 transition-colors">
                    Events &amp; {config.globalCms?.navLabels?.gallery || 'Gallery'}
                  </a>
                </li>
                <li>
                  <a href="#achievements" className="hover:text-amber-400 transition-colors">
                    Toppers &amp; Results
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Summary */}
            <div className="lg:col-span-3 space-y-3 min-w-0">
              <h3 className="font-display text-sm font-bold text-white tracking-wide">
                {config.globalCms?.sectionCopy?.footerContactTitle || 'Contact & Location'}
              </h3>
              <div className="space-y-2 text-xs sm:text-sm text-slate-400 break-words">
                <p>
                  {contact.addressLine1}, {contact.addressLine2}
                </p>
                <p>Phone: {contact.phonePrimary}</p>
                <p>Admissions: {contact.phoneAdmissions}</p>
                <p className="break-all sm:break-words">Email: {contact.emailAdmissions}</p>
              </div>
            </div>

            {/* Social Connect */}
            <div className="lg:col-span-3 space-y-4 min-w-0">
              <h3 className="font-display text-sm font-bold text-white tracking-wide">
                {config.globalCms?.sectionCopy?.footerFollowTitle || 'Follow Us'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {config.globalCms?.sectionCopy?.footerFollowDescription ||
                  'Stay connected with campus events, student achievements, and official updates across our social channels.'}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-400">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-amber-400 transition-colors"
                >
                  Facebook
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-amber-400 transition-colors"
                >
                  Instagram
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-amber-400 transition-colors"
                >
                  YouTube
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-400 transition-colors"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Copyright Bottom Row */}
          <div className="pt-8 pb-10 sm:pb-0 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 text-center sm:text-left">
            <div>
              © 2026 {config.name}. {config.globalCms?.sectionCopy?.footerCopyrightNote || 'All rights reserved.'}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <a href="#admissions" className="hover:text-white transition-colors">
                Mandatory Public Disclosure
              </a>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <a href="#contact" className="hover:text-white transition-colors">
                Privacy Policy
              </a>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1 hover:text-amber-400 transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>Admin Settings</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* FLOATING CIRCULAR SOCIAL & DIRECT PHONE DIAL QUICK-ACTION DOCK */}
      {permissions.showFloatingWhatsApp && (
        <div
          aria-label="Quick Social & Phone Actions"
          className="fixed bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5"
        >
          <div className="flex flex-col items-end gap-2">
            {/* 1. Facebook Circle */}
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit SRT School Official Facebook Page"
              style={{ animationDelay: '40ms' }}
              className="group relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-900/95 hover:bg-[#1877F2] text-white border border-blue-400/40 hover:border-blue-300 shadow-lg backdrop-blur-xs transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 hover:-translate-x-1 active:scale-95 animate-social-circle"
            >
              <span className="pointer-events-none absolute right-13 px-2.5 py-1 rounded-full bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-slate-700 shadow-md hidden sm:block">
                Facebook
              </span>
              <svg className="w-4 h-4 sm:w-5 sm:h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
              </svg>
            </a>

            {/* 2. Instagram Circle */}
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit SRT School Official Instagram Page"
              style={{ animationDelay: '110ms' }}
              className="group relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-900/95 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-500 hover:to-purple-600 text-white border border-pink-400/40 hover:border-pink-300 shadow-lg backdrop-blur-xs transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 hover:-translate-x-1 active:scale-95 animate-social-circle"
            >
              <span className="pointer-events-none absolute right-13 px-2.5 py-1 rounded-full bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-slate-700 shadow-md hidden sm:block">
                Instagram
              </span>
              <svg className="w-4 h-4 sm:w-5 sm:h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
              </svg>
            </a>

            {/* 3. YouTube Circle */}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit SRT School Official YouTube Channel"
              style={{ animationDelay: '180ms' }}
              className="group relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-900/95 hover:bg-[#FF0000] text-white border border-red-400/40 hover:border-red-300 shadow-lg backdrop-blur-xs transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 hover:-translate-x-1 active:scale-95 animate-social-circle"
            >
              <span className="pointer-events-none absolute right-13 px-2.5 py-1 rounded-full bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-slate-700 shadow-md hidden sm:block">
                YouTube
              </span>
              <svg className="w-4 h-4 sm:w-5 sm:h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </a>

            {/* 4. Direct Phone Dial Circle */}
            <a
              href={dialHref}
              aria-label={`Call ${config.name} directly at ${contact.phonePrimary}`}
              style={{ animationDelay: '250ms' }}
              className="group relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-blue-950 hover:bg-emerald-600 text-amber-400 hover:text-white border-2 border-amber-400/70 hover:border-emerald-300 shadow-lg transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 hover:-translate-x-1 active:scale-95 animate-social-circle"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-amber-400/60 animate-phone-halo"
              />
              <span className="pointer-events-none absolute right-13 px-2.5 py-1 rounded-full bg-slate-900/95 text-amber-300 text-[11px] font-semibold whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-slate-700 shadow-md hidden sm:block">
                Call {contact.phonePrimary}
              </span>
              <Phone className="w-4 h-4 sm:w-5 sm:h-5 relative z-10" />
            </a>

            {/* 5. WhatsApp Circle (matching circular dock icons) */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp with SRT School Admissions"
              style={{ animationDelay: '320ms' }}
              className="group relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/60 hover:border-emerald-200 shadow-lg transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 hover:-translate-x-1 active:scale-95 animate-social-circle"
            >
              <span className="pointer-events-none absolute right-13 px-2.5 py-1 rounded-full bg-slate-900/95 text-emerald-300 text-[11px] font-semibold whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 border border-slate-700 shadow-md hidden sm:block">
                WhatsApp
              </span>
              <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            </a>
          </div>
        </div>
      )}
    </>
  );
};
