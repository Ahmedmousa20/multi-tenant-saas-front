import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { LAYOUT_DIRECTION_ENUM } from '@/enums/layout-direction-enum';
import { ConfirmationDialogData } from '@/models/shared/confirmation-dialog-data';
import { LanguageService } from '@/services/shared/language.service';
import { Component, inject, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-confirmation-dialog',
  imports: [TranslatePipe],
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.scss',
})
export class ConfirmationDialogComponent {
  declare direction: LAYOUT_DIRECTION_ENUM;
  languageService = inject(LanguageService);

  constructor(
    public dialogRef: MatDialogRef<ConfirmationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationDialogData
  ) {
    this.direction = this.languageService.getDirection();
  }

  onConfirm(): void {
    this.dialogRef.close(DIALOG_ENUM.OK);
  }

  onCancel(): void {
    this.dialogRef.close(DIALOG_ENUM.CANCEL);
  }
}
