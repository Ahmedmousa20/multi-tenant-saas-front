import { Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { finalize, Subject, takeUntil } from 'rxjs';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';
import { StaffService } from '@/services/merchant/staff.service';
import { StaffUser } from '@/models/merchant/insights/merchant-insights';
import { StaffModalComponent } from '../staff-modal/staff-modal.component';
import { ORDER_BACKDROP_CLASS, ORDER_PANEL_CLASS } from '../../orders/order-ui';
import { LanguageService } from '@/services/shared/language.service';
import { ConfirmationService } from '@/services/shared/confirmation.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { DIALOG_ENUM } from '@/enums/dialog-enum';

@Component({
  selector: 'app-staff-list',
  imports: [FormsModule, TranslateModule, PageHeaderComponent],
  templateUrl: './staff-list.component.html',
  styleUrl: './staff-list.component.scss',
})
export class StaffListComponent implements OnInit, OnDestroy {
  private service = inject(StaffService);
  private matDialog = inject(MatDialog);
  private langService = inject(LanguageService);
  private translate = inject(TranslateService);
  private confirm = inject(ConfirmationService);
  private toast = inject(ToastService);
  private destroy$ = new Subject<void>();

  users: StaffUser[] = [];
  query = '';
  appliedQuery = '';
  page = 1;
  readonly pageSize = 20;
  totalItems = 0;
  totalPages = 0;
  loading = false;
  loadFailed = false;
  openMenuId: string | null = null;
  busyId: string | null = null;

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click')
  closeMenu(): void {
    this.openMenuId = null;
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.service
      .list(this.appliedQuery, this.page, this.pageSize)
      .pipe(finalize(() => (this.loading = false)), takeUntil(this.destroy$))
      .subscribe({
        next: (page) => {
          this.users = page.list;
          this.totalItems = page.pagination_info.total_items;
          this.totalPages = Math.max(1, page.pagination_info.total_pages);
        },
        error: () => (this.loadFailed = true),
      });
  }

  search(): void {
    this.appliedQuery = this.query;
    this.page = 1;
    this.load();
  }

  goTo(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.page) return;
    this.page = page;
    this.load();
  }

  openEditor(user?: StaffUser): void {
    this.matDialog
      .open(StaffModalComponent, {
        width: '100%',
        maxWidth: 'min(640px, calc(100vw - 24px))',
        maxHeight: 'calc(100dvh - 32px)',
        direction: this.langService.getDirection(),
        ariaModal: true,
        panelClass: ORDER_PANEL_CLASS,
        backdropClass: ORDER_BACKDROP_CLASS,
        ariaLabel: this.translate.instant(user ? 'STAFF.EDIT_TITLE' : 'STAFF.ADD_TITLE'),
        data: { user },
      })
      .afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe((saved) => saved && this.load());
  }

  toggleMenu(user: StaffUser, event: Event): void {
    event.stopPropagation();
    this.openMenuId = this.openMenuId === user.id ? null : user.id;
  }

  toggleActive(user: StaffUser): void {
    this.openMenuId = null;
    this.busyId = user.id;
    this.service
      .setActive(user.id, !user.is_active)
      .pipe(finalize(() => (this.busyId = null)))
      .subscribe((updated) => {
        Object.assign(user, updated);
        this.toast.show('success', updated.is_active ? 'STAFF.ACTIVATED' : 'STAFF.DEACTIVATED');
      });
  }

  remove(user: StaffUser): void {
    this.openMenuId = null;
    this.confirm
      .open({
        icon: 'warning',
        messages: [this.translate.instant('STAFF.DELETE_MESSAGE', { name: user.full_name ?? user.email })],
        confirmText: 'STAFF.DELETE',
      })
      .afterClosed()
      .subscribe((result: unknown) => {
        if (result !== DIALOG_ENUM.OK) return;
        this.busyId = user.id;
        this.service
          .delete(user.id)
          .pipe(finalize(() => (this.busyId = null)))
          .subscribe(() => {
            this.toast.show('success', 'STAFF.DELETED');
            if (this.users.length === 1 && this.page > 1) this.page--;
            this.load();
          });
      });
  }
}
