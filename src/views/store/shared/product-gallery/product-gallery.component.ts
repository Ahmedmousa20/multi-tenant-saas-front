import { Component, computed, ElementRef, inject, input, signal, ViewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ImageLightboxComponent } from '../image-lightbox/image-lightbox.component';

// The photos of a product: a slider (swipe, arrows, thumbnails); a tap on a photo opens it full screen.
@Component({
  selector: 'app-product-gallery',
  imports: [TranslatePipe, ImageLightboxComponent],
  templateUrl: './product-gallery.component.html',
  styleUrl: './product-gallery.component.scss',
})
export class ProductGalleryComponent {
  private document = inject(DOCUMENT);

  images = input<string[]>([]);
  alt = input<string>('');

  @ViewChild('track') track?: ElementRef<HTMLElement>;

  readonly current = signal(0);
  readonly lightboxOpen = signal(false);
  readonly count = computed(() => this.images().length);

  get isRtl(): boolean {
    return this.document.documentElement.dir === 'rtl';
  }

  // Called when the product changes (the page is reused for another product)
  reset(): void {
    this.current.set(0);
    this.lightboxOpen.set(false);
    this.track?.nativeElement.scrollTo({ left: 0, behavior: 'auto' });
  }

  go(step: number): void {
    const count = this.count();
    if (count < 2) return;
    this.scrollToSlide((this.current() + step + count) % count);
  }

  scrollToSlide(index: number, smooth = true): void {
    const track = this.track?.nativeElement;
    if (!track) return;
    this.current.set(index);
    // scrollLeft is negative in a right-to-left box
    const left = track.clientWidth * index * (this.isRtl ? -1 : 1);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }

  // Keeps the counter and thumbnails in step with a swipe
  onScroll(): void {
    const track = this.track?.nativeElement;
    if (!track || !track.clientWidth) return;
    const index = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    if (index !== this.current() && index < this.count()) this.current.set(index);
  }

  // Shows the photo with this address (the photo of the colour the customer picked)
  showImage(url: string): void {
    const index = this.images().indexOf(url);
    if (index >= 0 && index !== this.current()) this.scrollToSlide(index);
  }

  open(index: number): void {
    this.current.set(index);
    this.lightboxOpen.set(true);
  }

  // The slider follows the photo the customer stopped at in the full screen viewer
  onLightboxClosed(): void {
    this.lightboxOpen.set(false);
    this.scrollToSlide(this.current(), false);
  }
}
