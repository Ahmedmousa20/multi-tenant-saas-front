import { ModelInterceptorContract } from 'cast-response';
import { Category } from '@/models/merchant/category/category';

export class CategoryInterceptor implements ModelInterceptorContract<Category> {
  receive(model: Category): Category {
    return model;
  }

  send(model: Partial<Category>): Partial<Category> {
    model.name = (model.name ?? '').trim();
    // Read only fields of the API (sub categories are saved through sub_categories)
    delete model.parent_id;
    delete model.parent_name;
    delete model.sub_categories_count;
    return model;
  }
}
