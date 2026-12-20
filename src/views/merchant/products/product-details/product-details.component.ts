import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { finalize, Subject, takeUntil } from 'rxjs';
import { SharedService } from '@/services/shared.service';
import { ProductService } from '@/services/merchant/product.service';
import { Product } from '@/models/merchant/product/product';
import { Category } from '@/models/merchant/category/category';
import { ProductModalComponent } from '../product-modal/product-modal.component';
import { ViewModeEnum } from '@/enums/view-mode-enum';
import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { ROLES_ENUM } from '@/enums/roles-enum';
import { AuthService } from '@/services/auth/auth.service';
import { LanguageService } from '@/services/shared/language.service';
import { ConfirmationService } from '@/services/shared/confirmation.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { ProductGalleryComponent } from '@/views/store/shared/product-gallery/product-gallery.component';

@Component({
  selector: 'app-product-details',
  imports: [RouterModule, TranslateModule, DecimalPipe, ProductGalleryComponent],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.scss',
})
export class ProductDetailsComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private service = inject(ProductService);
  private matDialog = inject(MatDialog);
  private langService = inject(LanguageService);
  private translate = inject(TranslateService);
  private confirm = inject(ConfirmationService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  sharedService = inject(SharedService);
  private destroy$ = new Subject<void>();

  readonly isAdmin = this.auth.hasRole(ROLES_ENUM.Merchant);
  categories: Category[] = [];
  product: Product | null = null;
  id = 0;
  loading = false;
  loadFailed = false;
  busy = false;
  selectedImage = 0;
  // The photo addresses for the slider (swipe, arrows, thumbnails; a click opens them full screen)
  imageUrls: string[] = [];

  ngOnInit(): void {
    this.categories = this.route.snapshot.data['categories'] ?? [];
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.id = Number(params.get('id'));
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.service
      .getProduct(this.id)
      .pipe(finalize(() => (this.loading = false)), takeUntil(this.destroy$))
      .subscribe({
        next: (product) => {
          this.product = product;
          this.selectedImage = 0;
          this.imageUrls = (product.images ?? []).map((image) => image.url ?? '').filter((url) => !!url);
        },
        error: () => (this.loadFailed = true),
      });
  }

  // Price of one piece in a package
  tierUnitPrice(quantity: number, price: number): number {
    return quantity > 0 ? price / quantity : 0;
  }

  edit(): void {
    if (!this.product) return;
    const config = new MatDialogConfig();
    config.data = {
      model: this.product.clone<Product>(),
      viewMode: ViewModeEnum.EDIT,
      lookups: { categories: this.categories.filter((category) => category.is_active) },
    };
    config.width = '100%';
    config.maxWidth = 'min(1024px, calc(100vw - 24px))';
    config.disableClose = true;
    config.direction = this.langService.getDirection();
    config.ariaLabelledBy = 'editor-dialog-title';
    this.matDialog
      .open(ProductModalComponent, config)
      .afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe((result: DIALOG_ENUM) => result === DIALOG_ENUM.OK && this.load());
  }

  toggleArchived(): void {
    const product = this.product;
    if (!product) return;
    const archive = product.is_active;
    this.confirm
      .open({
        icon: archive ? 'warning' : 'info',
        messages: [this.translate.instant(archive ? 'PRODUCTS.ARCHIVE_MESSAGE' : 'PRODUCTS.RESTORE_MESSAGE', { name: product.name })],
        confirmText: archive ? 'PRODUCTS.ARCHIVE' : 'PRODUCTS.RESTORE',
      })
      .afterClosed()
      .subscribe((result: unknown) => {
        if (result !== DIALOG_ENUM.OK) return;
        this.busy = true;
        this.service
          .setArchived(product.id, archive)
          .pipe(finalize(() => (this.busy = false)))
          .subscribe((updated) => {
            this.product = updated;
            this.toast.show('success', archive ? 'PRODUCTS.ARCHIVED' : 'PRODUCTS.RESTORED');
          });
      });
  }
}
