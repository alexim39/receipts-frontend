import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { copyToClipboard, withUtm } from '../../core/share.utils';
import { ToastService } from '../../core/toast.service';

/**
 * Reusable social share bar for public pages & guides. WhatsApp comes first (primary green
 * button, opens WhatsApp with a ready-to-send message + link). Other links carry UTM
 * parameters so signup attribution records which platform the visit came from.
 */
@Component({
  selector: 'app-share-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="share-bar" [attr.aria-label]="label()">
      <div class="share-head">
        <span class="share-label">{{ label() }}</span>
        <span class="share-note">WhatsApp opens first with a ready-made message.</span>
      </div>
      <div class="share-row">
        <a class="btn btn-whatsapp btn-sm" [href]="links().whatsapp" target="_blank" rel="noopener">
          <span aria-hidden="true">💬</span> WhatsApp
        </a>
        <a class="btn btn-outline btn-sm" [href]="links().x" target="_blank" rel="noopener" aria-label="Share on X">X</a>
        <a class="btn btn-outline btn-sm" [href]="links().facebook" target="_blank" rel="noopener">Facebook</a>
        <a class="btn btn-outline btn-sm" [href]="links().linkedin" target="_blank" rel="noopener">LinkedIn</a>
        <a class="btn btn-outline btn-sm" [href]="links().telegram" target="_blank" rel="noopener">Telegram</a>
        <a class="btn btn-outline btn-sm" [href]="links().email">Email</a>
        <button type="button" class="btn btn-outline btn-sm" (click)="copyLink()">{{ copied() ? 'Link copied ✓' : 'Copy link' }}</button>
        <button type="button" class="btn btn-ghost btn-sm" (click)="more()">More…</button>
      </div>
    </section>
  `,
  styles: [
    `
      .share-bar {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .share-head {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 10px;
        align-items: baseline;
      }
      .share-label {
        font-weight: 700;
        font-size: 14px;
        color: var(--ink);
      }
      .share-note {
        font-size: 12.5px;
        color: var(--muted);
      }
      .share-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .share-row .btn {
        min-height: 38px;
        padding: 0 12px;
        font-size: 13px;
      }
    `,
  ],
})
export class ShareBarComponent {
  private toast = inject(ToastService);

  readonly url = input.required<string>();
  readonly text = input.required<string>();
  readonly title = input('');
  readonly campaign = input('share');
  readonly label = input('Share this page');
  readonly copied = signal(false);

  private linkFor(source: string): string {
    return withUtm(this.url(), source, this.campaign(), source === 'email' ? 'email' : 'social');
  }

  readonly links = computed(() => {
    const text = this.text();
    const title = this.title() || text.slice(0, 90);
    return {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n\n${this.linkFor('whatsapp')}`)}`,
      x: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(this.linkFor('x'))}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.linkFor('facebook'))}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(this.linkFor('linkedin'))}`,
      telegram: `https://t.me/share/url?url=${encodeURIComponent(this.linkFor('telegram'))}&text=${encodeURIComponent(text)}`,
      email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${this.linkFor('email')}`)}`,
    };
  });

  async copyLink(): Promise<void> {
    const ok = await copyToClipboard(this.url());
    if (ok) {
      this.copied.set(true);
      this.toast.success('Link copied — paste it in WhatsApp or anywhere');
      setTimeout(() => this.copied.set(false), 2500);
    } else {
      this.toast.error('Could not copy automatically. Press and hold the link in your browser address bar.');
    }
  }

  /** Native share sheet when available (WhatsApp first on phones); otherwise copies the link. */
  async more(): Promise<void> {
    const nav = navigator as any;
    if (typeof nav?.share === 'function') {
      try {
        await nav.share({ title: this.title() || this.label(), text: this.text(), url: this.url() });
        return;
      } catch (err: any) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await this.copyLink();
  }
}
