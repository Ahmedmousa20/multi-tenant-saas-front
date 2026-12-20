import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { finalize } from 'rxjs';
import { PageHeaderComponent } from '@/shared/page-header/page-header.component';
import { ShippingSettingsService } from '@/services/merchant/shipping-settings.service';
import { ShippingSettings } from '@/models/merchant/insights/merchant-insights';
import { GOVERNORATES } from '@/constants/governorates';
import { LanguageService } from '@/services/shared/language.service';
import { ToastService } from '@/services/shared/toast-service.service';

// Egypt's week starts on Saturday: that is the order the days are shown in.
const WEEK = [6, 0, 1, 2, 3, 4, 5];
const DAY_KEYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

@Component({
  selector: 'app-shipping-settings',
  imports: [FormsModule, TranslateModule, PageHeaderComponent],
  templateUrl: './shipping-settings.component.html',
  styleUrl: './shipping-settings.component.scss',
})
export class ShippingSettingsComponent implements OnInit {
  private service = inject(ShippingSettingsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  langService = inject(LanguageService);

  readonly governorates = GOVERNORATES;
  readonly week = WEEK;
  tab: 'schedule' | 'fees' = 'schedule';
  loading = true;
  loadFailed = false;
  saving = false;

  // Schedule: weekday -> selected governorates
  schedule: Record<number, Set<string>> = {};
  savedSchedule = '';
  openDay: number | null = null;
  daySearch = '';

  // Fees: governorate -> fee (empty = use the default fee)
  defaultFee: number | null = 60;
  fees: Record<string, number | null> = {};
  // Storefront customers pay no shipping (else they pay the fee of their governorate)
  freeShipping = false;
  savedFees = '';

  ngOnInit(): void {
    this.tab = this.route.snapshot.queryParamMap.get('tab') === 'fees' ? 'fees' : 'schedule';
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadFailed = false;
    this.service
      .get()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({ next: (settings) => this.apply(settings), error: () => (this.loadFailed = true) });
  }

  setTab(tab: 'schedule' | 'fees'): void {
    this.tab = tab;
    this.router.navigate([], { queryParams: { tab: tab === 'fees' ? 'fees' : null }, replaceUrl: true });
  }

  dayKey(day: number): string {
    return 'SHIPPING.' + DAY_KEYS[day];
  }

  label(value: string): string {
    return this.langService.getCurrentLanguage() === 'ar'
      ? value
      : (this.governorates.find((item) => item.value === value)?.label_en ?? value);
  }

  dayGovernorates(day: number): string[] {
    return this.governorates.map((item) => item.value).filter((value) => this.schedule[day].has(value));
  }

  filteredGovernorates() {
    const query = this.daySearch.trim().toLowerCase();
    return this.governorates.filter(
      (item) => !query || item.value.includes(query) || item.label_en.toLowerCase().includes(query)
    );
  }

  toggleDayMenu(day: number): void {
    this.openDay = this.openDay === day ? null : day;
    this.daySearch = '';
  }

  toggleGovernorate(day: number, governorate: string): void {
    const set = this.schedule[day];
    set.has(governorate) ? set.delete(governorate) : set.add(governorate);
  }

  clearDay(day: number): void {
    this.schedule[day].clear();
  }

  get scheduleChanged(): boolean {
    return this.serializeSchedule() !== this.savedSchedule;
  }

  get feesChanged(): boolean {
    return this.serializeFees() !== this.savedFees;
  }

  get feesValid(): boolean {
    const valid = (fee: number | null) => fee === null || (typeof fee === 'number' && fee >= 0 && fee <= 99999999);
    return this.defaultFee !== null && valid(this.defaultFee) && Object.values(this.fees).every(valid);
  }

  saveSchedule(): void {
    if (this.saving || !this.scheduleChanged) return;
    this.saving = true;
    const schedule = Object.entries(this.schedule).map(([day, set]) => ({ weekday: +day, governorates: [...set] }));
    this.service
      .saveSchedule(schedule)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe((settings) => {
        this.apply(settings);
        this.toast.show('success', 'SHIPPING.SCHEDULE_SAVED');
      });
  }

  saveFees(): void {
    if (this.saving || !this.feesChanged || !this.feesValid) return;
    this.saving = true;
    const fees = Object.entries(this.fees)
      .filter(([, fee]) => fee !== null && fee !== undefined && `${fee}` !== '')
      .map(([governorate, fee]) => ({ governorate, fee: Number(fee) }));
    this.service
      .saveFees(Number(this.defaultFee), fees, this.freeShipping)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe((settings) => {
        this.apply(settings);
        this.toast.show('success', 'SHIPPING.FEES_SAVED');
      });
  }

  private apply(settings: ShippingSettings): void {
    this.schedule = {};
    for (let day = 0; day < 7; day++) {
      this.schedule[day] = new Set(settings.schedule.find((item) => item.weekday === day)?.governorates ?? []);
    }
    this.defaultFee = settings.default_fee;
    this.freeShipping = !!settings.free_shipping_for_customers;
    this.fees = {};
    for (const governorate of this.governorates) {
      this.fees[governorate.value] = settings.fees.find((fee) => fee.governorate === governorate.value)?.fee ?? null;
    }
    this.savedSchedule = this.serializeSchedule();
    this.savedFees = this.serializeFees();
  }

  private serializeSchedule(): string {
    return JSON.stringify(Object.entries(this.schedule).map(([day, set]) => [day, [...set].sort()]));
  }

  private serializeFees(): string {
    return JSON.stringify([this.defaultFee, this.fees, this.freeShipping]);
  }
}
