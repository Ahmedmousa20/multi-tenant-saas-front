import { AlertDialogComponent } from '@/abstracts/base-components/alert-dialog/alert-dialog.component';
import { AlertDialogData } from '@/models/shared/alert-dialog-data';
import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

@Injectable({
  providedIn: 'root',
})
export class AlertService {
  matDialog = inject(MatDialog);

  showSuccessMessage(
    params: { icon?: string; messages?: string[]; buttonLabel?: string },
    dialogSize?: {
      width: string;
      maxWidth: string;
    }
  ) {
    return this.matDialog.open(AlertDialogComponent, {
      width: dialogSize?.width || '100%',
      maxWidth: dialogSize?.maxWidth || 'min(400px, calc(100vw - 24px))',
      hasBackdrop: true,
      data: <AlertDialogData>{
        icon: params.icon || 'success',
        messages: params.messages || ['COMMON.SAVED_SUCCESSFULLY'],
        okText: params.buttonLabel || 'COMMON.OK',
      },
    });
  }

  showErrorMessage(
    params: { icon?: string; messages?: string[]; buttonLabel?: string },
    dialogSize?: {
      width: string;
      maxWidth: string;
    }
  ) {
    return this.matDialog.open(AlertDialogComponent, {
      width: dialogSize?.width || '100%',
      maxWidth: dialogSize?.maxWidth || 'min(400px, calc(100vw - 24px))',
      hasBackdrop: true,
      data: <AlertDialogData>{
        icon: params.icon || 'error',
        messages: params.messages || ['COMMON.ERROR_OCCURRED'],
        okText: params.buttonLabel || 'COMMON.OK',
      },
    });
  }
}
