import { Component, inject, input, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { GOVERNORATES } from '@/constants/governorates';
import { LANGUAGE_ENUM } from '@/enums/language-enum';
import { LanguageService } from '@/services/shared/language.service';
import { ValidationMessagesComponent } from '../../../../shared/validation-message/validation-message.component';
import { GeniricAstricComponent } from '../../../../shared/geniric-astric/geniric-astric.component';

// The customer part of a storefront order form (name, phone, address...), used by the product page and the checkout.
// The parent owns the form group (built from PlaceOrder.buildForm) and the submit button.
@Component({
  selector: 'app-customer-fields',
  imports: [ReactiveFormsModule, TranslateModule, InputTextModule, TextareaModule, Select, ValidationMessagesComponent, GeniricAstricComponent],
  templateUrl: './customer-fields.component.html',
})
export class CustomerFieldsComponent implements OnInit {
  private languageService = inject(LanguageService);

  form = input.required<FormGroup>();
  governorates: { label: string; value: string }[] = [];

  constructor() {
    this.languageService.languageChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.fillGovernorates());
  }

  ngOnInit(): void {
    this.fillGovernorates();
  }

  control(name: string): FormControl {
    return this.form().get(name) as FormControl;
  }

  // The stored value is always the Arabic name; only the label follows the language
  private fillGovernorates(): void {
    const isArabic = this.languageService.getCurrentLanguage() === LANGUAGE_ENUM.ARABIC;
    this.governorates = GOVERNORATES.map((governorate) => ({
      label: isArabic ? governorate.value : governorate.label_en,
      value: governorate.value,
    }));
  }
}
