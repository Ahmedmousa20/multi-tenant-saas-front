import { Directive, inject, OnDestroy, OnInit } from '@angular/core';
import { PaginationInfo } from '@/models/shared/response/pagination-info';
import { MenuItem } from 'primeng/api';
import { BaseCrudService } from '@/abstracts/base-crud-service';
import { PaginationParams } from '@/models/shared/pagination-params';
import { PaginatedList } from '@/models/shared/response/paginated-list';
import { PaginatorState } from 'primeng/paginator';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { LanguageService } from '@/services/shared/language.service';
import { ConfirmationService } from '@/services/shared/confirmation.service';
import { AlertService } from '@/services/shared/alert.service';
import { TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';
import { isActiveOptionKeys } from '@/constants/options-status';

@Directive()
export abstract class BaseListComponent<
    Model,
    PopupComponent,
    TService extends BaseCrudService<Model, string | number>,
    FilterModel,
  >
  implements OnInit, OnDestroy
{
  abstract dialogSize: any;
  first: number = 0;
  rows: number = 10;
  destroy$: Subject<void> = new Subject<void>();

  paginationInfo: PaginationInfo = new PaginationInfo();
  breadcrumbs: MenuItem[] = [];
  list: Model[] = [];
  listLoadFailed = false;
  paginationParams: PaginationParams = new PaginationParams();
  matDialog = inject(MatDialog);
  activatedRoute = inject(ActivatedRoute);
  langService = inject(LanguageService);
  confirmService = inject(ConfirmationService);
  alertsService = inject(AlertService);
  translateService = inject(TranslateService);
  declare selectedModel?: Model;
  declare isActiveOptions: { label: string; value: boolean }[];

  // The filters used by the last search: paging keeps using them even if the inputs were edited afterwards
  protected appliedFilter?: FilterModel;

  abstract get filterModel(): FilterModel;

  abstract set filterModel(val: FilterModel);

  abstract get service(): TService;

  abstract openDialog(model: Model): void;

  abstract initListComponent(): void;

  openBaseDialog(
    popupComponent: PopupComponent,
    model: Model,
    viewMode: ViewModeEnum,
    lookups?: {
      [key: string]: any[];
    }
  ) {
    let dialogConfig: MatDialogConfig = new MatDialogConfig();
    dialogConfig.data = { model: model, lookups: lookups, viewMode: viewMode };
    dialogConfig.width = this.dialogSize.width;
    dialogConfig.maxWidth = `min(${this.dialogSize.maxWidth}, calc(100vw - 24px))`;
    dialogConfig.disableClose = true;
    dialogConfig.direction = this.langService.getDirection();
    dialogConfig.ariaLabelledBy = 'editor-dialog-title';
    const dialogRef = this.matDialog.open(popupComponent as any, dialogConfig);

    return dialogRef
      .afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe((result: DIALOG_ENUM) => {
        if (result && result == DIALOG_ENUM.OK) {
          this.reloadList();
        }
      });
  }

  ngOnInit() {
    this.initBreadcrumbs();
    this.fillIsActiveOptions();
    // The first page comes from the route resolver
    const initialPage: PaginatedList<Model> | null | undefined = this.activatedRoute.snapshot.data['list'];
    this.listLoadFailed = initialPage === null;
    this.list = initialPage?.list ?? [];
    const paginationInfo = initialPage?.pagination_info;
    if (paginationInfo) {
      this.paginationInfo = paginationInfo;
    }

    this.initListComponent();
    // Listen to language changes
    this.translateService.onLangChange.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.initBreadcrumbs();
      this.fillIsActiveOptions();
      this.listenToLanguageChanges();
    });
  }

  loadList() {
    return this.service.loadPaginated(this.paginationParams, { ...(this.appliedFilter ?? {}) });
  }

  // Loads the current page again with the current filters (after add / edit / status change)
  reloadList() {
    this.loadList().subscribe({
      next: (response) => this.handleLoadListSuccess(response),
      error: () => this.handleLoadListError(),
    });
  }

  search() {
    this.appliedFilter = { ...this.filterModel };
    this.paginationParams.page_number = 1;
    this.first = 0;
    this.reloadList();
  }

  resetSearch(filterModel?: FilterModel) {
    this.filterModel = filterModel ? filterModel : ({} as FilterModel);
    this.appliedFilter = undefined;
    this.paginationParams.page_number = 1;
    this.paginationParams.page_size = 10;
    this.first = 0;
    this.reloadList();
  }

  onPageChange(event: PaginatorState) {
    this.first = event.first!;
    this.rows = event.rows!;
    this.paginationParams.page_number = Math.floor(this.first / this.rows) + 1;
    this.paginationParams.page_size = this.rows;
    this.loadList().subscribe({
      next: (response) => {
        this.handleLoadListSuccess(response);
        this.scrollToTopPage();
      },
      error: () => this.handleLoadListError(),
    });
  }

  handleLoadListSuccess(response: PaginatedList<Model>) {
    this.listLoadFailed = false;
    this.list = response.list || [];

    if (response.pagination_info) {
      this.paginationInfoMap(response);
    } else {
      this.paginationInfo.total_items = this.list.length;
    }
  }

  handleLoadListError() {
    this.listLoadFailed = true;
    this.list = [];
    this.paginationInfo.total_items = 0;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  paginationInfoMap(response: PaginatedList<Model>) {
    const paginationInfo = response.pagination_info;
    this.paginationInfo.total_items = paginationInfo.total_items || 0;
    this.paginationParams.page_size = paginationInfo.page_size || 10;
    this.paginationParams.page_number = paginationInfo.current_page || 1;

    this.rows = this.paginationParams.page_size;
    this.first = (this.paginationParams.page_number - 1) * this.paginationParams.page_size;
  }

  protected abstract getBreadcrumbKeys(): {
    labelKey: string;
    icon?: string;
    routerLink?: string;
  }[];

  private initBreadcrumbs(): void {
    this.breadcrumbs = this.getBreadcrumbKeys().map((item) => ({
      label: item.labelKey,
      icon: item.icon,
      routerLink: item.routerLink,
    }));
  }

  fillIsActiveOptions() {
    this.isActiveOptions = isActiveOptionKeys.map((option) => ({
      label: this.translateService.instant(option.labelKey),
      value: option.value,
    }));
  }

  scrollToTopPage() {
    const table = document.querySelector('table');
    if (table) {
      const elementPosition = table.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: elementPosition,
        behavior: 'smooth',
      });
    }
  }

  protected listenToLanguageChanges(): void {
    // default no-op
  }
}
