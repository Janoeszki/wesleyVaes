import { Service, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

export interface ConfirmState extends ConfirmOptions {
  confirmLabel: string;
  cancelLabel: string;
  tone: 'danger' | 'primary';
}

@Service()
export class ConfirmService {
  readonly active = signal<ConfirmState | null>(null);
  private resolver: ((result: boolean) => void) | null = null;

  // Opens a confirmation dialog instead of window.confirm and resolves with the user's choice.
  // Resolves any previously open dialog to false before replacing it.
  ask(options: ConfirmOptions): Promise<boolean> {
    if (this.resolver) {
      this.resolver(false);
    }

    this.active.set({
      title: options.title,
      message: options.message,
      confirmLabel: options.confirmLabel ?? 'Bevestigen',
      cancelLabel: options.cancelLabel ?? 'Annuleren',
      tone: options.tone ?? 'danger',
    });

    return new Promise<boolean>((resolve) => {
      this.resolver = resolve;
    });
  }

  respond(confirmed: boolean): void {
    const resolve = this.resolver;
    this.resolver = null;
    this.active.set(null);
    if (resolve) {
      resolve(confirmed);
    }
  }
}
