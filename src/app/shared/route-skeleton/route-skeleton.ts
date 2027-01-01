import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type RouteSkeletonPage =
  | 'dashboard'
  | 'receipts'
  | 'buyer-receipt'
  | 'auth'
  | 'auth-login'
  | 'auth-register'
  | 'public-view'
  | 'staff'
  | 'account'
  | 'change-password'
  | 'invoice-editor'
  | 'mirror-setup'
  | 'team'
  | 'upgrade';

const PAGE_LABELS: Record<RouteSkeletonPage, string> = {
  dashboard: 'dashboard',
  receipts: 'receipts',
  'buyer-receipt': 'receipt details',
  auth: 'login page',
  'auth-login': 'login page',
  'auth-register': 'create account page',
  'public-view': 'receipt link',
  staff: 'staff workspace',
  account: 'account settings',
  'change-password': 'change password page',
  'invoice-editor': 'invoice editor',
  'mirror-setup': 'receipt style & business profile',
  team: 'team & locations',
  upgrade: 'plans & pricing',
};

/**
 * Route-level loading skeleton shown while a lazy page branch (mobile or desktop) is downloaded.
 * Renders the page's shell/structure instead of a bare text placeholder, with separate responsive
 * layouts for phone/tablet (<960px) and desktop (>=960px) branches. Purely decorative; announces
 * the loading page to assistive technology via role=status.
 */
@Component({
  selector: 'app-route-skeleton',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './route-skeleton.html',
  styleUrl: './route-skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteSkeletonComponent {
  readonly page = input.required<RouteSkeletonPage>();
  /** True when the target branch is the native mobile view (phones & tablets <960px). */
  readonly mobile = input(true);
  protected readonly label = computed(() => PAGE_LABELS[this.page()] ?? 'page');
}
