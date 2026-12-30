import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private snack = inject(MatSnackBar);

  success(message: string): void {
    this.snack.open(message, 'OK', { duration: 3500, horizontalPosition: 'center', verticalPosition: 'bottom', panelClass: 'ro-snack-success' });
  }

  info(message: string): void {
    this.snack.open(message, 'OK', { duration: 3500, horizontalPosition: 'center', verticalPosition: 'bottom' });
  }

  error(message: string): void {
    this.snack.open(message || 'Something went wrong. Please try again.', 'Close', {
      duration: 6000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: 'ro-snack-error',
    });
  }

  undo(message: string, onUndo: () => void): void {
    const ref = this.snack.open(message, 'Undo', {
      duration: 6500,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: 'ro-snack-undo',
    });
    ref.onAction().subscribe(() => onUndo());
  }

  /**
   * Success state: confirm, reassure and offer the next step as a tappable action
   * (e.g. "Receipt RCT-0001 is ready — share it with your customer" [Share]).
   */
  successNext(message: string, actionLabel: string, onAction: () => void): void {
    const ref = this.snack.open(message, actionLabel, {
      duration: 8000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: 'ro-snack-success',
    });
    ref.onAction().subscribe(() => onAction());
  }
}
