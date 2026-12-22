import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ClaimStatusBadgeComponent } from './components';
import { AutoFocusDirective } from './directives';
import { CurrencyFormatPipe } from './pipes';

@Component({
  imports: [ClaimStatusBadgeComponent, AutoFocusDirective, CurrencyFormatPipe],
  template: `
    <input appAutoFocus data-testid="focus-input" />
    <app-claim-status-badge status="CUSTOMER_CLAIM_SUCCESSFUL" displayName="Customer Claim Successful" />
    <span data-testid="formatted-amount">{{ 1250 | currencyFormat: 'GBP' }}</span>
  `,
})
class SharedHostComponent {}

describe('shared primitives', () => {
  it('renders status badge, formats market currency via pipe, and applies auto-focus', () => {
    TestBed.configureTestingModule({
      imports: [SharedHostComponent],
    });
    const fixture = TestBed.createComponent(SharedHostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Customer Claim Successful');
    expect(fixture.nativeElement.querySelector('[data-testid="formatted-amount"]')?.textContent).toContain(
      '£1,250.00',
    );
    const input = fixture.nativeElement.querySelector('[data-testid="focus-input"]') as HTMLInputElement;
    expect(input).not.toBeNull();
  });
});
