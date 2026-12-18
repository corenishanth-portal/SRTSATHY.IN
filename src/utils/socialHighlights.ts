export interface ParsedSocialLink {
  platform: 'YouTube' | 'Instagram';
  kindLabel: 'Video' | 'Shorts' | 'Reel' | 'Post';
  embedUrl: string;
  thumbnailUrl: string | null;
}

export function extractYouTubeVideoId(rawUrl: string): string {
  const url = (rawUrl || '').trim();
  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  const shortMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:shorts|embed)\/)([a-zA-Z0-9_-]{11})/);
  return watchMatch?.[1] || shortMatch?.[1] || '';
}

/**
 * Extracts platform, media type, and thumbnail from any pasted YouTube or Instagram link.
 */
export function parseSocialLink(rawUrl: string): ParsedSocialLink {
  const url = (rawUrl || '').trim();
  const isInstagram = /instagram\.com/i.test(url);

  if (isInstagram) {
    const isReel = /\/reel(s)?\//i.test(url);
    return {
      platform: 'Instagram',
      kindLabel: isReel ? 'Reel' : 'Post',
      embedUrl: url,
      thumbnailUrl: null
    };
  }

  const videoId = extractYouTubeVideoId(url);
  const isShort = /youtube\.com\/shorts\//i.test(url);
  return {
    platform: 'YouTube',
    kindLabel: isShort ? 'Shorts' : 'Video',
    embedUrl: videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0` : url,
    thumbnailUrl: videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null
  };
}

/**
 * Dynamically calculates days/weeks/months elapsed since the link was pasted into Admin.
 */
export function formatRelativeDaysFromIso(
  pastedAt?: string,
  fallbackLabel?: string,
  nowMs: number = Date.now()
): string {
  if (!pastedAt) return fallbackLabel || 'Recently posted';
  const pastedMs = Date.parse(pastedAt);
  if (Number.isNaN(pastedMs)) return fallbackLabel || 'Recently posted';

  const diffDays = Math.max(0, Math.floor((nowMs - pastedMs) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 7) return `${diffDays} days ago`;
  const weeks = Math.floor(diffDays / 7);
  if (diffDays < 30) return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  const months = Math.floor(diffDays / 30);
  return months === 1 ? '1 month ago' : `${months} months ago`;
}

/**
 * Formats numeric video likes consistently on the social card footer.
 */
export function formatSocialLikes(likesCount?: number, fallbackLabel?: string): string {
  if (typeof likesCount === 'number' && Number.isFinite(likesCount) && likesCount >= 0) {
    if (likesCount >= 1000) {
      return `${(likesCount / 1000).toFixed(1).replace(/\.0$/, '')}K likes`;
    }
    return `${likesCount.toLocaleString('en-IN')} ${likesCount === 1 ? 'like' : 'likes'}`;
  }
  return fallbackLabel || '0 likes';
}

/**
 * Formats exact interactive like count for visitor-clickable counters (e.g. "35,701 Likes").
 */
export function formatExactLikes(likesCount?: number): string {
  const safeCount =
    typeof likesCount === 'number' && Number.isFinite(likesCount)
      ? Math.max(0, Math.round(likesCount))
      : 0;
  return `${safeCount.toLocaleString('en-IN')} ${safeCount === 1 ? 'Like' : 'Likes'}`;
}
