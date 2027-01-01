import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';
import { unsavedChangesGuard } from './core/unsaved-changes.guard';
import { NOINDEX_ROBOTS, SeoConfig } from './core/seo.service';
import {
  aboutSeo,
  authSeo,
  helpSeo,
  homeSeo,
  notFoundSeo,
  pricingSeo,
  privacySeo,
  privateSeo,
  termsSeo,
} from './core/seo-content';
import { guidesHubSeo } from './features/guides/guides.meta';

/**
 * Resolve per-article SEO (title, description, OG image, Article/FAQ/HowTo JSON-LD) from the slug.
 * The full guide content module is loaded lazily so it stays out of the initial bundle.
 */
async function guideSeoResolver(route: { paramMap: { get(key: string): string | null } }): Promise<SeoConfig> {
  const slug = route.paramMap.get('slug') || '';
  const m = await import('./features/guides/guides.data');
  const guide = m.getGuide(slug);
  if (guide) return m.guideSeo(guide);
  return {
    title: 'Guide not found — Receipts.online',
    description: 'That guide does not exist or may have been moved. Browse all Receipts.online guides for Nigerian businesses.',
    path: `/guides/${slug}`,
    robots: NOINDEX_ROBOTS,
  };
}

export const routes: Routes = [
  {
    path: '',
    title: 'Receipts.online — Digital Invoices & Receipts for Nigerian Businesses',
    data: { seo: homeSeo() },
    loadComponent: () => import('./features/landing/index.component').then((m) => m.LandingIndexComponent),
  },
  {
    path: 'pricing',
    title: 'Pricing — Free, Starter, Pro & Business Plans | Receipts.online',
    data: { seo: pricingSeo() },
    loadComponent: () => import('./features/pricing/index.component').then((m) => m.PricingIndexComponent),
  },
  {
    path: 'about',
    title: 'About Receipts.online — Built by Async Solutions for Nigerian Businesses',
    data: { seo: aboutSeo() },
    loadComponent: () => import('./features/about/index.component').then((m) => m.AboutIndexComponent),
  },
  {
    path: 'guides',
    title: 'Guides & Resources for Nigerian Businesses | Receipts.online',
    data: { seo: guidesHubSeo() },
    loadComponent: () => import('./features/guides/index.component').then((m) => m.GuidesIndexComponent),
  },
  {
    path: 'guides/:slug',
    resolve: { seo: guideSeoResolver },
    loadComponent: () => import('./features/guides/guide-index.component').then((m) => m.GuideIndexComponent),
  },
  {
    path: 'auth',
    title: 'Login or create your free account — Receipts.online',
    canActivate: [guestGuard],
    data: { seo: authSeo() },
    loadComponent: () => import('./features/auth/index.component').then((m) => m.AuthIndexComponent),
  },
  {
    path: 'privacy',
    title: 'Privacy Policy — Receipts.online',
    data: { kind: 'privacy', seo: privacySeo() },
    loadComponent: () => import('./features/legal/index.component').then((m) => m.LegalIndexComponent),
  },
  {
    path: 'terms',
    title: 'Terms of Service — Receipts.online',
    data: { kind: 'terms', seo: termsSeo() },
    loadComponent: () => import('./features/legal/index.component').then((m) => m.LegalIndexComponent),
  },
  {
    path: 'help',
    title: 'Help & FAQ — Using Receipts.online',
    data: { seo: helpSeo() },
    loadComponent: () => import('./features/help/index.component').then((m) => m.HelpIndexComponent),
  },
  {
    path: 'v/:slug',
    title: 'Your invoice — Receipts.online',
    data: {
      seo: {
        title: 'Your invoice — Receipts.online',
        description: 'View, download or pay your invoice or receipt securely on Receipts.online.',
        robots: NOINDEX_ROBOTS,
      } satisfies SeoConfig,
    },
    loadComponent: () => import('./features/public-view/index.component').then((m) => m.PublicViewIndexComponent),
  },
  {
    // Internal print route used by the backend's server-side PDF renderer (token-gated).
    path: 'print/invoice',
    title: 'Print invoice',
    data: { seo: privateSeo('Print invoice', '/print/invoice') },
    loadComponent: () => import('./features/print/print-invoice').then((m) => m.PrintInvoicePage),
  },
  {
    path: 'staff',
    title: 'Staff workspace — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Staff workspace — Receipts.online', '/staff') },
    loadComponent: () => import('./features/staff/index.component').then((m) => m.StaffHomeIndexComponent),
  },
  {
    path: 'change-password',
    title: 'Change password — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Change password — Receipts.online', '/change-password') },
    loadComponent: () => import('./features/change-password/index.component').then((m) => m.ChangePasswordIndexComponent),
  },
  {
    path: 'settings/team',
    title: 'Team & locations — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Team & locations — Receipts.online', '/settings/team') },
    loadComponent: () => import('./features/team/index.component').then((m) => m.TeamIndexComponent),
  },
  {
    path: 'settings/mirror',
    title: 'Receipt style & business profile — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Receipt style & business profile — Receipts.online', '/settings/mirror') },
    loadComponent: () => import('./features/mirror-setup/index.component').then((m) => m.MirrorSetupIndexComponent),
  },
  {
    path: 'dashboard',
    title: 'Dashboard — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Dashboard — Receipts.online', '/dashboard') },
    loadComponent: () => import('./features/dashboard/index.component').then((m) => m.DashboardIndexComponent),
  },
  {
    path: 'receipts',
    title: 'My receipts — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('My receipts — Receipts.online', '/receipts') },
    loadComponent: () => import('./features/buyer-receipts/index.component').then((m) => m.ReceiptsIndexComponent),
  },
  {
    path: 'receipts/:id',
    title: 'Receipt details — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Receipt details — Receipts.online', '/receipts') },
    loadComponent: () => import('./features/buyer-receipts/buyer-receipt-detail-index.component').then((m) => m.BuyerReceiptDetailIndexComponent),
  },
  {
    path: 'invoices/new',
    title: 'New invoice — Receipts.online',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { seo: privateSeo('New invoice — Receipts.online', '/invoices/new') },
    loadComponent: () => import('./features/invoice-editor/index.component').then((m) => m.InvoiceEditorIndexComponent),
  },
  {
    path: 'invoices/:id/edit',
    title: 'Edit invoice — Receipts.online',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { seo: privateSeo('Edit invoice — Receipts.online', '/invoices/new') },
    loadComponent: () => import('./features/invoice-editor/index.component').then((m) => m.InvoiceEditorIndexComponent),
  },
  {
    path: 'upgrade',
    title: 'Upgrade to Pro — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Plans & pricing — Receipts.online', '/upgrade') },
    loadComponent: () => import('./features/upgrade/index.component').then((m) => m.UpgradeIndexComponent),
  },
  {
    path: 'settings/account',
    title: 'Account settings — Receipts.online',
    canActivate: [authGuard],
    data: { seo: privateSeo('Account settings — Receipts.online', '/settings/account') },
    loadComponent: () => import('./features/account/index.component').then((m) => m.AccountIndexComponent),
  },
  {
    path: '**',
    title: 'Page not found — Receipts.online',
    data: { seo: notFoundSeo() },
    loadComponent: () => import('./features/not-found/index.component').then((m) => m.NotFoundIndexComponent),
  },
];
