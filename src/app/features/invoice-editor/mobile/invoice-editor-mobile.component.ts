import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InvoiceRendererComponent } from '../../../shared/invoice-renderer/invoice-renderer';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { InvoiceEditorPage } from '../invoice-editor';

/**
 * Native mobile invoice-editor view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from InvoiceEditorPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-invoice-editor-mobile',
  standalone: true,
  imports: [FormsModule, RouterLink, InvoiceRendererComponent, ErrorStateComponent],
  templateUrl: '../invoice-editor.html',
  styleUrls: ['../invoice-editor.scss', '../../../mobile/reused-mobile.scss', './invoice-editor-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceEditorMobileComponent extends InvoiceEditorPage {}
