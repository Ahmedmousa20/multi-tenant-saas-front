import { Directive, HostListener, ElementRef } from '@angular/core';

@Directive({
    selector: '[autoDir]'
})
export class AutoDirDirective {

    constructor(private el: ElementRef<HTMLInputElement>) { }

    @HostListener('input', ['$event'])
    onInput(event: any) {
        const input = this.el.nativeElement;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const isArabic = /[\u0600-\u06FF]/.test(input.value);

        input.style.direction = isArabic ? 'rtl' : 'ltr';
        input.style.textAlign = isArabic ? 'right' : 'left';
        setTimeout(() => {
            input.setSelectionRange(start, end);
        }, 0);
    }
}
