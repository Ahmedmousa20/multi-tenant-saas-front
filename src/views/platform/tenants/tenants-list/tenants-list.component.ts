import { TranslateModule } from '@ngx-translate/core';
import { Component, inject } from '@angular/core';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { PaginatorModule } from 'primeng/paginator';
import { InputTextModule } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { FormsModule } from '@angular/forms';
import { filter, switchMap, takeUntil } from 'rxjs';
import { TenantModalComponent } from '../tenant-modal/tenant-modal.component';
import { BaseListComponent } from '@/abstracts/base-components/base-list/base-list.component';
import { Tenant } from '@/models/platform/tenant/tenant';
import { TenantFilter } from '@/models/platform/tenant/tenant-filter';
import { TenantService } from '@/services/platform/tenant.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { BreedCrumbComponent } from '../../../../shared/breed-crumb/breed-crumb.component';
import { GeniricStatusIconComponent } from '../../../../shared/geniric-status-icon/geniric-status-icon.component';

@Component({
  selector: 'app-tenants-list',
  imports: [
    InputTextModule,
    TableModule,
    CommonModule,
    PaginatorModule,
    FormsModule,
    Select,
    Tag,
    BreedCrumbComponent,
    TranslateModule,
    GeniricStatusIconComponent,
  ],
  templateUrl: './tenants-list.component.html',
  styleUrl: './tenants-list.component.scss',
})
export class TenantsListComponent extends BaseListComponent<
  Tenant,
  TenantModalComponent,
  TenantService,
  TenantFilter
> {
  dialogSize = {
    width: '100%',
    maxWidth: '1024px',
  };
  tenantService = inject(TenantService);
  toastService = inject(ToastService);
  filterModel: TenantFilter = new TenantFilter();
  declare isOverdueOptions: { label: string; value: boolean }[];

  override get service() {
    return this.tenantService;
  }

  override initListComponent(): void {
    this.fillIsOverdueOptions();
  }

  protected override listenToLanguageChanges(): void {
    this.fillIsOverdueOptions();
  }

  protected override getBreadcrumbKeys() {
    return [{ labelKey: 'TENANTS.TENANTS' }];
  }

  fillIsOverdueOptions() {
    this.isOverdueOptions = [
      { label: this.translateService.instant('TENANTS.OVERDUE'), value: true },
      { label: this.translateService.instant('TENANTS.PAID'), value: false },
    ];
  }

  override openDialog(model: Tenant): void {
    const viewMode = model.id ? ViewModeEnum.EDIT : ViewModeEnum.CREATE;
    this.openBaseDialog(TenantModalComponent as any, model, viewMode);
  }

  addOrEditModel(tenant?: Tenant): void {
    // A copy is edited, so the row in the table changes only after a successful save
    this.openDialog(tenant ? tenant.clone<Tenant>() : new Tenant());
  }

  // The address of the storefront of this tenant: {subdomain}.{base domain}
  getStoreUrl(tenant: Tenant): string {
    const { protocol, host } = window.location;
    const baseDomain = host.substring(host.indexOf('.') + 1);
    return `${protocol}//${tenant.subdomain}.${baseDomain}`;
  }

  // Suspend a merchant who has not paid, or restore the store. No data is deleted.
  toggleStatus(tenant: Tenant): void {
    const activate = !tenant.is_active;

    const dialogRef = this.confirmService.open({
      icon: 'warning',
      messages: [activate ? 'TENANTS.CONFIRM_ACTIVATE' : 'TENANTS.CONFIRM_DEACTIVATE'],
      confirmText: activate ? 'TENANTS.ACTIVATE' : 'TENANTS.DEACTIVATE',
      cancelText: 'COMMON.CANCEL',
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntil(this.destroy$))
      .pipe(filter((result) => result == DIALOG_ENUM.OK))
      .pipe(switchMap(() => this.tenantService.setStatus(tenant.id, activate)))
      .subscribe({
        next: () => {
          this.toastService.show(
            'success',
            activate ? 'TENANTS.ACTIVATED_SUCCESSFULLY' : 'TENANTS.DEACTIVATED_SUCCESSFULLY'
          );
          this.reloadList();
        },
        error: () => {
          // already shown to the user by the auth interceptor
        },
      });
  }
}
