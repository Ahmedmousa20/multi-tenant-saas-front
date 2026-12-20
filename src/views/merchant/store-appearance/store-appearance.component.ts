import { Component, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';
import { StoreSettingsService } from '@/services/merchant/store-settings.service';
import { StoreSettings } from '@/models/merchant/store-settings';
import { AuthService } from '@/services/auth/auth.service';
import { ToastService } from '@/services/shared/toast-service.service';
import { FileUploadConfig } from '@/constants/file-upload.url';
import { storefrontUrl } from '@/utils/store-url';

// The cover spot is wide (about 8:3). The API refuses the same pictures; checking here first saves an upload.
const MIN_RATIO = 2.35;
const MAX_RATIO = 3.0;

interface PickedImage {
  name: string;
  type: string;
  dataUrl: string;
  width: number;
  height: number;
}

type CoverError =
  | { key: 'STORE_APPEARANCE.ERROR_TYPE' }
  | { key: 'STORE_APPEARANCE.ERROR_FILE_SIZE'; max: number }
  | { key: 'STORE_APPEARANCE.ERROR_TOO_SMALL'; width: number; height: number; minWidth: number; minHeight: number }
  | { key: 'STORE_APPEARANCE.ERROR_SHAPE'; width: number; height: number }
  | { key: 'STORE_APPEARANCE.ERROR_READ' };

// Store appearance: the cover picture of the storefront home page. The merchant keeps the default cover
// (brand colour and brand name) or uploads a picture of the right size.
@Component({
  selector: 'app-store-appearance',
  imports: [TranslateModule, PageHeaderComponent],
  templateUrl: './store-appearance.component.html',
  styleUrl: './store-appearance.component.scss',
})
export class StoreAppearanceComponent implements OnInit {
  private service = inject(StoreSettingsService);
  private authService = inject(AuthService);
  private toast = inject(ToastService);

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly accept = FileUploadConfig.IMAGE_ACCEPT;
  readonly maxFileSize = FileUploadConfig.MAX_FILE_SIZE;
  settings: StoreSettings | null = null;
  loading = true;
  loadFailed = false;
  saving = false;
  // A picture chosen and checked, not saved yet
  picked: PickedImage | null = null;
  error: CoverError | null = null;

  get brandName(): string {
    return this.authService.getUser().value?.brand_name ?? '';
  }

  get storeLink(): string | null {
    const subdomain = this.authService.getUser().value?.subdomain;
    return subdomain ? storefrontUrl(subdomain) : null;
  }

  // What the preview shows: the picked picture, else the saved one, else null (default cover)
  get previewUrl(): string | null {
    return this.picked?.dataUrl ?? this.settings?.hero_image_url ?? null;
  }

  get usesDefault(): boolean {
    return !this.settings?.hero_image_url;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.service
      .get()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({ next: (settings) => (this.settings = settings), error: () => (this.loadFailed = true) });
  }

  chooseFile(): void {
    this.fileInput?.nativeElement.click();
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.settings) return;

    this.error = null;
    this.picked = null;

    if (!FileUploadConfig.ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.error = { key: 'STORE_APPEARANCE.ERROR_TYPE' };
      return;
    }
    if (file.size > this.maxFileSize * 1024 * 1024) {
      this.error = { key: 'STORE_APPEARANCE.ERROR_FILE_SIZE', max: this.maxFileSize };
      return;
    }

    let image: PickedImage;
    try {
      const dataUrl = await readAsDataUrl(file);
      const { width, height } = await imageSize(dataUrl);
      image = { name: file.name, type: file.type, dataUrl, width, height };
    } catch {
      this.error = { key: 'STORE_APPEARANCE.ERROR_READ' };
      return;
    }

    const { hero_min_width: minWidth, hero_min_height: minHeight } = this.settings;
    if (image.width < minWidth || image.height < minHeight) {
      this.error = { key: 'STORE_APPEARANCE.ERROR_TOO_SMALL', width: image.width, height: image.height, minWidth, minHeight };
      return;
    }
    const ratio = image.width / image.height;
    if (ratio < MIN_RATIO || ratio > MAX_RATIO) {
      this.error = { key: 'STORE_APPEARANCE.ERROR_SHAPE', width: image.width, height: image.height };
      return;
    }

    this.picked = image;
  }

  cancelPicked(): void {
    this.picked = null;
    this.error = null;
  }

  savePicked(): void {
    const picked = this.picked;
    if (!picked || this.saving) return;
    this.saving = true;
    this.service
      .setHeroImage(picked.name, picked.type, picked.dataUrl)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (settings) => {
          this.settings = settings;
          this.picked = null;
          this.toast.show('success', 'STORE_APPEARANCE.COVER_SAVED');
        },
        // The API's message is shown by the error interceptor; the picked picture stays so it can be tried again
      });
  }

  useDefault(): void {
    if (this.saving || this.usesDefault) return;
    this.saving = true;
    this.service
      .removeHeroImage()
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (settings) => {
          this.settings = settings;
          this.picked = null;
          this.error = null;
          this.toast.show('success', 'STORE_APPEARANCE.DEFAULT_RESTORED');
        },
      });
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function imageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('unreadable image'));
    image.src = src;
  });
}
