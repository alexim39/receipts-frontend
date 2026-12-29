import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page center-screen">
      <div class="big-emoji" aria-hidden="true">🧾</div>
      <h1 class="h2">We couldn't find that page</h1>
      <p class="muted">The page may have been moved, or the link may be incomplete. Check the address and try again.</p>
      <div class="row wrap" style="justify-content: center">
        <a class="btn btn-primary" routerLink="/">Go to home</a>
        <a class="btn btn-outline" routerLink="/dashboard">Go to dashboard</a>
      </div>
    </div>
  `,
  styles: [
    `
      .big-emoji {
        font-size: 54px;
        line-height: 1;
      }
    `,
  ],
})
export class NotFoundPage {}
