import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';
import { unsavedChangesGuard } from './core/unsaved-changes.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Receipts.online — Turn your paper receipt booklet into a smart digital link',
    loadComponent: () => import('./features/landing/landing').then((m) => m.LandingPage),
  },
  {
    path: 'auth',
    title: 'Login or create account — Receipts.online',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/auth').then((m) => m.AuthPage),
  },
  {
    path: 'privacy',
    title: 'Privacy Policy — Receipts.online',
    data: { kind: 'privacy' },
    loadComponent: () => import('./features/legal/legal').then((m) => m.LegalPage),
  },
  {
    path: 'terms',
    title: 'Terms of Service — Receipts.online',
    data: { kind: 'terms' },
    loadComponent: () => import('./features/legal/legal').then((m) => m.LegalPage),
  },
  {
    path: 'help',
    title: 'Help & FAQ — Receipts.online',
    loadComponent: () => import('./features/help/help').then((m) => m.HelpPage),
  },
  {
    path: 'v/:slug',
    title: 'Your invoice — Receipts.online',
    loadComponent: () => import('./features/public-view/public-view').then((m) => m.PublicViewPage),
  },
  {
    // Internal print route used by the backend's server-side PDF renderer (token-gated).
    path: 'print/invoice',
    title: 'Print invoice',
    loadComponent: () => import('./features/print/print-invoice').then((m) => m.PrintInvoicePage),
  },
  {
    path: 'settings/mirror',
    title: 'Receipt style & business profile — Receipts.online',
    canActivate: [authGuard],
    loadComponent: () => import('./features/mirror-setup/mirror-setup').then((m) => m.MirrorSetupPage),
  },
  {
    path: 'dashboard',
    title: 'Dashboard — Receipts.online',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
  },
  {
    path: 'invoices/new',
    title: 'New invoice — Receipts.online',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/invoice-editor/invoice-editor').then((m) => m.InvoiceEditorPage),
  },
  {
    path: 'invoices/:id/edit',
    title: 'Edit invoice — Receipts.online',
    canActivate: [authGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./features/invoice-editor/invoice-editor').then((m) => m.InvoiceEditorPage),
  },
  {
    path: 'upgrade',
    title: 'Upgrade to Pro — Receipts.online',
    canActivate: [authGuard],
    loadComponent: () => import('./features/upgrade/upgrade').then((m) => m.UpgradePage),
  },
  {
    path: 'settings/account',
    title: 'Account settings — Receipts.online',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account').then((m) => m.AccountPage),
  },
  {
    path: '**',
    title: 'Page not found — Receipts.online',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
