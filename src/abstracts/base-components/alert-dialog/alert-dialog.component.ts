import { AlertDialogData } from '@/models/shared/alert-dialog-data';
import { Component, Inject, inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { LAYOUT_DIRECTION_ENUM } from '@/enums/layout-direction-enum';
import { LanguageService } from '@/services/shared/language.service';

@Component({
  selector: 'app-alert-dialog',
  imports: [TranslatePipe],
  templateUrl: './alert-dialog.component.html',
  styleUrl: './alert-dialog.component.scss',
})
export class AlertDialogComponent implements OnInit {
  declare direction: LAYOUT_DIRECTION_ENUM;
  languageService = inject(LanguageService);
  dialogRef = inject(MatDialogRef<AlertDialogComponent>);

  constructor(@Inject(MAT_DIALOG_DATA) public data: AlertDialogData) {
    this.direction = this.languageService.getDirection();
  }

  get iconClass(): string {
    switch (this.data.icon) {
      case 'success':
        return 'pi pi-check-circle text-success-text';
      case 'error':
        return 'pi pi-times-circle text-danger';
      case 'info':
        return 'pi pi-info-circle text-primary';
      case 'warning':
        return 'pi pi-exclamation-triangle text-warning-text';
      default:
        return '';
    }
  }

  ngOnInit(): void {
    setTimeout(() => {
      this.dialogRef.close();
    }, 2000);
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
