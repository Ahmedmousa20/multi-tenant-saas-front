import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { Breadcrumb } from 'primeng/breadcrumb';

@Component({
  selector: 'app-breed-crumb',
  imports: [Breadcrumb, TranslateModule, CommonModule],
  templateUrl: './breed-crumb.component.html',
  styleUrl: './breed-crumb.component.scss',
})
export class BreedCrumbComponent implements OnChanges {
  @Input() breadcrumbs: any = [];
  @Input() homeTitle?: string;
  @Input() title: string = '';
  updatedBreadcrumbs: any[] = [];

  ngOnChanges() {
    this.setupBreadcrumbs();
  }

  setupBreadcrumbs() {
    const homeCrumb = { label: this.homeTitle };
    if (this.breadcrumbs?.length) {
      this.updatedBreadcrumbs = [
        homeCrumb,
        ...this.breadcrumbs.map((b: { label: any; icon: any; routerLink: any }) => ({
          label: b.label || '',
          icon: b.icon,
          routerLink: b.routerLink,
        })),
      ];
    } else {
      this.updatedBreadcrumbs = [homeCrumb];
    }
  }
}
