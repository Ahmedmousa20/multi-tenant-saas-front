import { LAYOUT_DIRECTION_ENUM } from '@/enums/layout-direction-enum';
import { LanguageService } from '@/services/shared/language.service';
import { Directive, inject, OnInit } from '@angular/core';
import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { FormGroup } from '@angular/forms';
import { catchError, exhaustMap, filter, isObservable, Observable, of, Subject, switchMap } from 'rxjs';
import { DIALOG_ENUM } from '@/enums/dialog-enum';
import { MatDialogRef } from '@angular/material/dialog';
import { ToastService } from '@/services/shared/toast-service.service';
import { TranslateService } from '@ngx-translate/core';

@Directive()
export abstract class BasePopupComponent<Model extends BaseCrudModel<any, any, any>>
  implements OnInit
{
  abstract model: Model;
  abstract form: FormGroup;
  declare direction: LAYOUT_DIRECTION_ENUM;
  languageService = inject(LanguageService);
  save$: Subject<void> = new Subject();
  dialogRef = inject(MatDialogRef);
  translate = inject(TranslateService);
  toastr = inject(ToastService);

  constructor() {
    this.direction = this.languageService.getDirection();
  }

  ngOnInit() {
    this.initPopup();
    this.buildForm();
    this.listenToSave();
  }

  abstract initPopup(): void;

  abstract buildForm(): void;

  abstract saveFail(error: Error): void;

  abstract afterSave(model: Model, dialogRef: MatDialogRef<any, any>): void;

  abstract beforeSave(model: Model, form: FormGroup): Observable<boolean> | boolean;

  abstract prepareModel(model: Model, form: FormGroup): Observable<Model> | Model;

  listenToSave() {
    this.save$
      // call before Save callback
      .pipe(
        switchMap(() => {
          // show the errors of every input when the user submits
          this.markFormFieldsAsTouched(this.form);
          const result = this.beforeSave(this.model, this.form);
          return isObservable(result) ? result : of(result);
        })
      )
      // filter the return value from saveBeforeCallback and allow only the true
      .pipe(filter((value) => value))
      .pipe(
        switchMap((_) => {
          const result = this.prepareModel(this.model, this.form);
          return isObservable(result) ? result : of(result);
        })
      )
      .pipe(
        exhaustMap((model: Model) => {
          const save$ = (model as BaseCrudModel<any, any>).save();
          return save$.pipe(
            catchError((error) => {
              this.saveFail(error);
              return of({
                error: error,
                model,
              });
            })
          );
        })
      )
      .pipe(
        filter((value) => {
          return (
            !value.hasOwnProperty('error') || (value.hasOwnProperty('error') && value.error == null)
          );
        })
      )
      .subscribe((model: Model) => {
        this.afterSave(model, this.dialogRef);
        this.dialogRef.close(DIALOG_ENUM.OK);
      });
  }

  close() {
    this.dialogRef.close();
  }

  markFormFieldsAsTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach((control) => {
      control.markAsTouched();
      control.updateValueAndValidity();
    });
  }
}
