import { RenderMode, ServerRoute } from '@angular/ssr';
import { GUIDE_META } from './features/guides/guides.meta';

/**
 * Static prerendering (SSG) routes: every public, indexable page is rendered to real HTML
 * at build time so Google, Bing and AI crawlers get complete content without executing JS.
 * Everything else (auth, dashboard, invoices, settings, /v/:slug) stays client-rendered.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'pricing', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'help', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: 'guides', renderMode: RenderMode.Prerender },
  {
    path: 'guides/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => GUIDE_META.map((g) => ({ slug: g.slug })),
  },
  { path: '**', renderMode: RenderMode.Client },
];
