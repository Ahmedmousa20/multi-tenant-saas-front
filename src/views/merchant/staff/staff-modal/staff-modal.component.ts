import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { StaffService } from '@/services/merchant/staff.service';
import { StaffRole, StaffUser } from '@/models/merchant/insights/merchant-insights';
import { ToastService } from '@/services/shared/toast-service.service';

export interface StaffModalData {
  user?: StaffUser;
}

// At least 8 characters with an upper case letter, a lower case letter, a digit and a symbol (same rule as the API)
export const STAFF_PASSWORD_PATTERN = '(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,100}';

@Component({
  selector: 'app-staff-modal',
  imports: [FormsModule, TranslateModule],
  templateUrl: './staff-modal.component.html',
})
export class StaffModalComponent {
  private dialog = inject<MatDialogRef<StaffModalComponent, StaffUser>>(MatDialogRef);
  private data = inject<StaffModalData>(MAT_DIALOG_DATA);
  private service = inject(StaffService);
  private toast = inject(ToastService);

  readonly user = this.data.user;
  readonly isEdit = !!this.user;
  readonly passwordPattern = STAFF_PASSWORD_PATTERN;
  fullName = this.user?.full_name ?? '';
  email = this.user?.email ?? '';
  role: StaffRole = this.user?.role ?? 'staff';
  password = '';
  showPassword = false;
  saving = false;

  // You cannot change your own role
  get roleLocked(): boolean {
    return !!this.user?.is_current_user;
  }

  save(form: NgForm): void {
    form.form.markAllAsTouched();
    if (form.invalid || this.saving) return;
    this.saving = true;
    const model = {
      full_name: this.fullName.trim(),
      email: this.email.trim(),
      role: this.role,
      password: this.isEdit ? null : this.password,
    };
    const request = this.user ? this.service.update(this.user.id, model) : this.service.create(model);
    request.pipe(finalize(() => (this.saving = false))).subscribe((saved) => {
      this.toast.show('success', this.isEdit ? 'STAFF.UPDATED' : 'STAFF.CREATED');
      this.dialog.close(saved);
    });
  }

  close(): void {
    if (!this.saving) this.dialog.close();
  }
}
