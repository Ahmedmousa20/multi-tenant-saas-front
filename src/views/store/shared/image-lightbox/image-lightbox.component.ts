import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  model,
  OnDestroy,
  output,
  ViewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

// Full screen viewer of the product photos: arrows, keyboard (Esc, ← →), swipe, thumbnails and a close button.
// The parent shows it with @if and removes it on (closed).
@Component({
  selector: 'app-image-lightbox',
  imports: [TranslatePipe],
  templateUrl: './image-lightbox.component.html',
  styleUrl: './image-lightbox.component.scss',
})
export class ImageLightboxComponent implements AfterViewInit, OnDestroy {
  private document = inject(DOCUMENT);
  private host = inject(ElementRef<HTMLElement>);

  images = input.required<string[]>();
  alt = input<string>('');
  index = model(0);
  closed = output<void>();

  @ViewChild('closeButton') closeButton?: ElementRef<HTMLButtonElement>;

  private previousFocus: HTMLElement | null = null;
  private previousOverflow = '';
  private swipeStartX: number | null = null;
  private swipeStartY = 0;
  // A swipe that ends on the dark area must not count as a click on it
  private swiped = false;

  get isRtl(): boolean {
    return this.document.documentElement.dir === 'rtl';
  }

  ngAfterViewInit(): void {
    // Moved to the end of the page, so no sticky or transformed parent can cover or clip it
    this.document.body.appendChild(this.host.nativeElement);
    this.previousFocus = this.document.activeElement as HTMLElement | null;
    this.previousOverflow = this.document.body.style.overflow;
    // The page behind does not scroll while the photos are open
    this.document.body.style.overflow = 'hidden';
    this.closeButton?.nativeElement.focus();
  }

  ngOnDestroy(): void {
    this.document.body.style.overflow = this.previousOverflow;
    this.previousFocus?.focus?.();
  }

  close(): void {
    this.closed.emit();
  }

  go(step: number): void {
    const count = this.images().length;
    if (count < 2) return;
    this.index.set((this.index() + step + count) % count);
  }

  show(index: number): void {
    this.index.set(index);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      // The arrow that points "forward" depends on the reading direction
      const forward = this.isRtl ? 'ArrowLeft' : 'ArrowRight';
      this.go(event.key === forward ? 1 : -1);
    } else if (event.key === 'Tab') {
      this.keepFocusInside(event);
    }
  }

  onPointerDown(event: PointerEvent): void {
    this.swiped = false;
    this.swipeStartX = event.clientX;
    this.swipeStartY = event.clientY;
  }

  onPointerUp(event: PointerEvent): void {
    if (this.swipeStartX === null) return;
    const dx = event.clientX - this.swipeStartX;
    const dy = event.clientY - this.swipeStartY;
    this.swipeStartX = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    this.swiped = true;
    // Swiping towards the reading direction's start shows the next photo
    const towardsStart = this.isRtl ? dx > 0 : dx < 0;
    this.go(towardsStart ? 1 : -1);
  }

  // A click on the dark area around the photo closes the viewer
  onBackdropClick(event: MouseEvent): void {
    if (this.swiped) {
      this.swiped = false;
      return;
    }
    if (event.target === event.currentTarget) this.close();
  }

  private keepFocusInside(event: KeyboardEvent): void {
    const focusable = Array.from(
      (this.host.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('button:not([disabled])')
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && this.document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && this.document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
