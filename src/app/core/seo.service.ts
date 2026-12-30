import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot } from '@angular/router';

/** Canonical production origin (APP_BASE_URL on the backend). Every public URL uses this host. */
export const SITE_URL = 'https://receipts.online';
export const SITE_NAME = 'Receipts.online';
export const DEFAULT_OG_IMAGE = '/og/home.png';
export const DEFAULT_OG_IMAGE_ALT = 'Receipts.online — digital invoices and receipts for Nigerian businesses';
export const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
export const NOINDEX_ROBOTS = 'noindex, nofollow';

/**
 * Optional social profile / app identifiers. Fill these in when the profiles exist —
 * tags are emitted automatically once non-empty (same env-style hooks as the backend /v/ tags).
 */
export const TWITTER_SITE = '';
export const TWITTER_CREATOR = '';
export const FB_APP_ID = '';

export interface SeoConfig {
  title: string;
  description: string;
  /** Canonical path (e.g. '/', '/pricing', '/guides/invoice-vs-receipt'). Derived from the URL when omitted. */
  path?: string;
  robots?: string;
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown>[];
  publishedTime?: string;
  modifiedTime?: string;
  articleSection?: string;
  articleAuthor?: string;
}

/**
 * Single place that keeps <head> correct for every route:
 * title, description, robots, canonical, Open Graph, Twitter/X cards and JSON-LD.
 * Runs during Angular prerendering (SSG) so crawlers and AI bots get complete HTML,
 * and again on every client-side navigation.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private doc = inject(DOCUMENT);

  /** Absolute URL on the canonical host. */
  absolute(pathOrUrl: string | undefined | null, fallback = ''): string {
    const value = String(pathOrUrl || fallback || '');
    if (/^https?:\/\//i.test(value)) return value;
    if (!value) return `${SITE_URL}/`;
    return `${SITE_URL}${value.startsWith('/') ? '' : '/'}${value}`;
  }

  /** Canonical URL for a path (always https://receipts.online, no trailing slash except the root). */
  canonicalUrl(path: string): string {
    const clean = String(path || '/').split(/[?#]/)[0] || '/';
    if (clean === '/' || clean === '') return `${SITE_URL}/`;
    return `${SITE_URL}/${clean.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  }

  applyFromRoute(snapshot: ActivatedRouteSnapshot, urlAfterRedirects = '/'): void {
    // Collect the matched route chain and look for `data.seo` from the deepest route upwards.
    const chain: ActivatedRouteSnapshot[] = [];
    let current: ActivatedRouteSnapshot | null = snapshot;
    while (current) {
      chain.push(current);
      current = current.firstChild;
    }
    let seo: SeoConfig | null = null;
    for (let i = chain.length - 1; i >= 0; i--) {
      const data = chain[i].data && chain[i].data['seo'];
      if (data) {
        seo = data as SeoConfig;
        break;
      }
    }
    if (!seo) return;
    const urlPath = String(urlAfterRedirects || '/').split(/[?#]/)[0] || '/';
    this.apply({ ...seo, path: seo.path ?? urlPath });
  }

  apply(config: SeoConfig): void {
    const path = config.path || '/';
    const canonical = this.canonicalUrl(path);
    const robots = config.robots || DEFAULT_ROBOTS;
    const image = this.absolute(config.image, DEFAULT_OG_IMAGE);
    const imageAlt = config.imageAlt || DEFAULT_OG_IMAGE_ALT;
    const type = config.type || 'website';

    this.title.setTitle(config.title);

    this.meta.updateTag({ name: 'description', content: config.description });
    this.meta.updateTag({ name: 'robots', content: robots });
    this.meta.updateTag({ property: 'og:type', content: type });
    this.meta.updateTag({ property: 'og:site_name', content: SITE_NAME });
    this.meta.updateTag({ property: 'og:locale', content: 'en_NG' });
    this.meta.updateTag({ property: 'og:title', content: config.title });
    this.meta.updateTag({ property: 'og:description', content: config.description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ property: 'og:image', content: image });
    // LinkedIn/Facebook also read og:image:secure_url when the image is served over HTTPS.
    this.meta.updateTag({ property: 'og:image:secure_url', content: image });
    this.meta.updateTag({ property: 'og:image:alt', content: imageAlt });
    if (config.imageWidth) this.meta.updateTag({ property: 'og:image:width', content: String(config.imageWidth) });
    else this.meta.removeTag('property="og:image:width"');
    if (config.imageHeight) this.meta.updateTag({ property: 'og:image:height', content: String(config.imageHeight) });
    else this.meta.removeTag('property="og:image:height"');
    if (config.imageType) this.meta.updateTag({ property: 'og:image:type', content: config.imageType });
    else this.meta.removeTag('property="og:image:type"');
    if (FB_APP_ID) this.meta.updateTag({ property: 'fb:app_id', content: FB_APP_ID });
    else this.meta.removeTag('property="fb:app_id"');

    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    if (TWITTER_SITE) this.meta.updateTag({ name: 'twitter:site', content: TWITTER_SITE });
    else this.meta.removeTag('name="twitter:site"');
    if (TWITTER_CREATOR) this.meta.updateTag({ name: 'twitter:creator', content: TWITTER_CREATOR });
    else this.meta.removeTag('name="twitter:creator"');
    this.meta.updateTag({ name: 'twitter:title', content: config.title });
    this.meta.updateTag({ name: 'twitter:description', content: config.description });
    this.meta.updateTag({ name: 'twitter:image', content: image });
    this.meta.updateTag({ name: 'twitter:image:alt', content: imageAlt });

    if (type === 'article' && config.publishedTime) {
      this.meta.updateTag({ property: 'article:published_time', content: config.publishedTime });
    } else {
      this.meta.removeTag('property="article:published_time"');
    }
    if (type === 'article' && config.modifiedTime) {
      this.meta.updateTag({ property: 'article:modified_time', content: config.modifiedTime });
    } else {
      this.meta.removeTag('property="article:modified_time"');
    }
    if (type === 'article' && config.articleSection) {
      this.meta.updateTag({ property: 'article:section', content: config.articleSection });
    } else {
      this.meta.removeTag('property="article:section"');
    }
    if (type === 'article' && config.articleAuthor) {
      this.meta.updateTag({ property: 'article:author', content: config.articleAuthor });
    } else {
      this.meta.removeTag('property="article:author"');
    }

    this.setCanonical(canonical);
    this.setJsonLd(config.jsonLd);
  }

  private setCanonical(href: string): void {
    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private setJsonLd(nodes: Record<string, unknown>[] | undefined): void {
    const existing = this.doc.getElementById('seo-jsonld');
    if (existing) existing.remove();
    if (!nodes || !nodes.length) return;
    const script = this.doc.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('id', 'seo-jsonld');
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
    this.doc.head.appendChild(script);
  }
}
