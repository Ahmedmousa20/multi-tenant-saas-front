import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { CustomValidators } from '@/validators/custom-validators';
import { Validators } from '@angular/forms';
import { InterceptModel } from 'cast-response';
import { CategoryService } from '@/services/merchant/category.service';
import { CategoryInterceptor } from '@/model-interceptors/merchant/category.interceptor';

const { send, receive } = new CategoryInterceptor();

// Property names are the column names of the "categories" table
@InterceptModel({ send, receive })
export class Category extends BaseCrudModel<Category, CategoryService> {
  override $$__service_name__$$: string = 'CategoryService';
  declare name: string;
  declare is_active: boolean;
  declare created_at: string;
  declare updated_at: string | null;
  declare row_version: number;

  getName(): string {
    return this.name;
  }

  buildForm() {
    const { name, is_active } = this;

    return {
      name: [name, [Validators.required, Validators.maxLength(CustomValidators.defaultLengths.NAME_MAX)]],
      is_active: [is_active !== undefined ? is_active : true],
    };
  }
}
