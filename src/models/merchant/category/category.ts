import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { CustomValidators } from '@/validators/custom-validators';
import { Validators } from '@angular/forms';
import { InterceptModel } from 'cast-response';
import { CategoryService } from '@/services/merchant/category.service';
import { CategoryInterceptor } from '@/model-interceptors/merchant/category.interceptor';

const { send, receive } = new CategoryInterceptor();

// A sub category, edited inside its main category
export interface SubCategory {
  id: number | null;
  name: string;
  is_active: boolean;
  // Read only: a sub category that has products cannot be removed
  products_count?: number;
  // The third level under a sub category. null / undefined = not loaded (left as it is on save)
  sub_categories?: SubCategory[] | null;
}

// Property names are the column names of the "categories" table
@InterceptModel({ send, receive })
export class Category extends BaseCrudModel<Category, CategoryService> {
  override $$__service_name__$$: string = 'CategoryService';
  declare name: string;
  declare is_active: boolean;
  // Read only: null = a main category; otherwise the main category it belongs to (two levels only)
  declare parent_id: number | null;
  // The sub categories of a main category: the full list is sent on save (missing rows are removed)
  declare sub_categories: SubCategory[] | undefined;
  // Read only, filled by the API
  declare parent_name: string | null;
  declare sub_categories_count: number;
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
