import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { HelpTutorialConfig, youtubeEmbedUrl, youtubePosterUrls, youtubeWatchUrl } from '../help-tutorial';

/**
 * Branded, click-to-play YouTube tutorial card used by the Help page on phones/tablets and desktop.
 *
 * The poster + play button are rendered at build time (prerender-safe); the privacy-enhanced
 * youtube-nocookie iframe is only created after the user presses play, so nothing is requested
 * from YouTube on page load and there is no layout shift.
 */
@Component({
  selector: 'app-help-tutorial-video',
  standalone: true,
  templateUrl: './tutorial-video.component.html',
  styleUrl: './tutorial-video.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelpTutorialVideoComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly video = input.required<HelpTutorialConfig>();

  protected readonly playing = signal(false);
  protected readonly frameReady = signal(false);
  protected readonly posterLoaded = signal(false);
  private readonly posterIndex = signal(0);
  private readonly posterRef = viewChild<ElementRef<HTMLImageElement>>('poster');

  constructor() {
    // The prerendered poster can finish loading before hydration attaches (load)/(error);
    // sync the state once after the first render so a cached poster never stays invisible.
    afterNextRender(() => {
      const img = this.posterRef()?.nativeElement;
      if (!img || !img.complete) return;
      if (img.naturalWidth > 0) this.posterLoaded.set(true);
      else this.onPosterError();
    });
  }

  /** Angular requires iframe URLs to be explicitly trusted as a resource URL. */
  protected readonly embedUrl = computed(() => {
    const url = youtubeEmbedUrl(this.video().watchUrl);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : '';
  });
  protected readonly watchUrl = computed(() => youtubeWatchUrl(this.video().watchUrl));
  private readonly posters = computed(() => youtubePosterUrls(this.video().watchUrl));
  protected readonly posterUrl = computed(() => this.posters()[this.posterIndex()] ?? '');
  protected readonly showFallback = computed(() => this.posterIndex() >= this.posters().length);

  protected play(): void {
    if (!this.embedUrl()) return;
    this.playing.set(true);
  }

  protected onPosterLoad(): void {
    this.posterLoaded.set(true);
  }

  protected onPosterError(): void {
    this.posterLoaded.set(false);
    this.posterIndex.update((index) => index + 1);
  }

  protected onFrameLoad(frame: HTMLIFrameElement): void {
    this.frameReady.set(true);
    frame.focus({ preventScroll: true });
  }
}
