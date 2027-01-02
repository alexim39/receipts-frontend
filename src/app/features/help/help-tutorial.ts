/**
 * Single source of truth for the how-to video shown on /help (mobile + desktop) and its
 * VideoObject structured data. To swap the tutorial, replace `watchUrl` and update the
 * video metadata below so structured data stays accurate.
 */
export interface HelpTutorialConfig {
  /** Small label above the heading. */
  eyebrow: string;
  /** Visible section heading (also used for accessible labels). */
  heading: string;
  /** Short intro shown above the player. */
  description: string;
  /** Canonical YouTube link — watch, youtu.be, Shorts, live or embed URLs are all accepted. */
  watchUrl: string;
  /** The video's own title on YouTube (VideoObject.name). */
  videoTitle: string;
  /** ISO-8601 publish date from YouTube (VideoObject.uploadDate). */
  uploadDate: string;
  /** ISO-8601 duration, e.g. PT2M41S (VideoObject.duration). */
  durationIso: string;
}

export const HELP_TUTORIAL: HelpTutorialConfig = {
  eyebrow: 'Video tutorial',
  heading: 'See how Receipts.online works',
  description:
    'Watch how to set up your business, create an invoice or receipt, and share it with customers on WhatsApp in a few taps.',
  watchUrl: 'https://www.youtube.com/watch?v=vfj4b-7XRrk',
  videoTitle: 'MarketSpase Online Business Opportunity | How It Works & How to Get Started',
  uploadDate: '2026-12-07T08:28:50-08:00',
  durationIso: 'PT2M41S',
};

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/** Extract the 11-character YouTube video id from any common YouTube URL (or a bare id). */
export function youtubeVideoId(url: string): string {
  const value = String(url || '').trim();
  if (!value) return '';
  if (YOUTUBE_ID_PATTERN.test(value)) return value;
  const patterns = [
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /\/embed\/([A-Za-z0-9_-]{11})/,
    /\/shorts\/([A-Za-z0-9_-]{11})/,
    /\/live\/([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match) return match[1];
  }
  return '';
}

/** Privacy-enhanced, click-to-play embed URL (youtube-nocookie.com). */
export function youtubeEmbedUrl(url: string): string {
  const id = youtubeVideoId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1` : '';
}

/** Poster candidates, best quality first, used for the click-to-play facade. */
export function youtubePosterUrls(url: string): string[] {
  const id = youtubeVideoId(url);
  return id ? [`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`] : [];
}

/** Canonical watch link for the "Watch on YouTube" fallback. */
export function youtubeWatchUrl(url: string): string {
  const id = youtubeVideoId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : url;
}
