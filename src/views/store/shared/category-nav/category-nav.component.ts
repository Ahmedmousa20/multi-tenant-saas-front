import { Component, DestroyRef, ElementRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { filter } from 'rxjs';
import { StoreCategory, StoreProductService } from '@/services/store/store-product.service';
import { StoreInfoService } from '@/services/store/store-info.service';
import { mainCategories, mainCategoryOf, subCategories } from '@/utils/store-categories';

interface MenuSub {
  category: StoreCategory;
  // The third level under this sub category
  children: StoreCategory[];
}

interface MenuCategory {
  category: StoreCategory;
  subs: MenuSub[];
}

// The category menu under the storefront header. Wide screens: one row of main categories, a main category
// with sub categories opens a dropdown (hover, focus or click); a sub category with a third level opens a
// second column beside it. Small screens: one button that opens the list, each level folded under the one above.
@Component({
  selector: 'app-category-nav',
  imports: [RouterModule, TranslateModule],
  templateUrl: './category-nav.component.html',
  styleUrl: './category-nav.component.scss',
})
export class CategoryNavComponent implements OnInit {
  private storeProductService = inject(StoreProductService);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private destroyRef = inject(DestroyRef);
  storeInfoService = inject(StoreInfoService);

  menu = signal<MenuCategory[]>([]);
  // Wide screens: the main category whose dropdown is open, and the sub category whose column is open
  openId = signal<number | null>(null);
  openSubId = signal<number | null>(null);
  // Small screens: the list is open, and which main category is unfolded
  mobileOpen = signal(false);
  mobileExpandedId = signal<number | null>(null);
  mobileExpandedSubId = signal<number | null>(null);
  // The main category of the products page being shown, marked in the menu
  activeMainId = signal<number | null>(null);
  private categories: StoreCategory[] = [];

  get productsLink(): string {
    return this.storeInfoService.storeBase + '/products';
  }

  ngOnInit(): void {
    this.storeProductService
      .loadCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories = categories;
          this.menu.set(
            mainCategories(categories).map((category) => ({
              category,
              subs: subCategories(categories, category.id).map((sub) => ({
                category: sub,
                children: subCategories(categories, sub.id),
              })),
            }))
          );
          this.updateActive(this.router.url);
        },
        // The store works without the menu
        error: () => this.menu.set([]),
      });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.closeAll();
        this.updateActive(event.urlAfterRedirects);
      });
  }

  toggle(id: number): void {
    this.openSubId.set(null);
    this.openId.set(this.openId() === id ? null : id);
  }

  open(id: number): void {
    if (this.openId() !== id) this.openSubId.set(null);
    this.openId.set(id);
  }

  close(id: number): void {
    if (this.openId() === id) {
      this.openId.set(null);
      this.openSubId.set(null);
    }
  }

  // Pointing at or focusing a sub category shows its third level column (or closes the column of another one)
  showSub(sub: MenuSub): void {
    this.openSubId.set(sub.children.length ? sub.category.id : null);
  }

  // Focus leaving a menu item (and its dropdown) closes the dropdown
  onFocusOut(event: FocusEvent, id: number): void {
    const item = event.currentTarget as HTMLElement;
    if (!item.contains(event.relatedTarget as Node | null)) this.close(id);
  }

  toggleMobile(): void {
    this.mobileOpen.set(!this.mobileOpen());
  }

  toggleMobileGroup(id: number): void {
    this.mobileExpandedSubId.set(null);
    this.mobileExpandedId.set(this.mobileExpandedId() === id ? null : id);
  }

  toggleMobileSub(id: number): void {
    this.mobileExpandedSubId.set(this.mobileExpandedSubId() === id ? null : id);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.closeAll();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    const id = this.openId();
    if (id !== null) {
      this.openId.set(null);
      this.host.nativeElement.querySelector<HTMLElement>(`[data-menu-trigger="${id}"]`)?.focus();
    }
  }

  private closeAll(): void {
    this.openId.set(null);
    this.openSubId.set(null);
    this.mobileOpen.set(false);
  }

  private updateActive(url: string): void {
    const tree = this.router.parseUrl(url);
    const path = url.split(/[?#]/)[0];
    const category = Number(tree.queryParams['category']);
    const onProducts = path.endsWith('/products');
    this.activeMainId.set(onProducts && category > 0 ? (mainCategoryOf(this.categories, category)?.id ?? null) : null);
  }
}
