import { AfterViewInit, Directive, ElementRef, booleanAttribute, inject, input } from '@angular/core';

@Directive({
  selector: '[appAutoFocus]',
})
export class AutoFocusDirective implements AfterViewInit {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly appAutoFocus = input(true, { transform: booleanAttribute });

  ngAfterViewInit(): void {
    if (this.appAutoFocus()) {
      this.elementRef.nativeElement.focus();
    }
  }
}
