import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SharedService {
  private _sideMenuToggle: Subject<void> = new Subject<void>();

    private _sideMenuToggleVAL: Subject<Boolean> = new Subject<Boolean>();
  sideMenuToggle$ = this._sideMenuToggle;

  
  toggleSideMenu(): void {
    this._sideMenuToggle.next();
  }
}
