import { ModelInterceptorContract } from 'cast-response';
import { Category } from '@/models/merchant/category/category';

export class CategoryInterceptor implements ModelInterceptorContract<Category> {
  receive(model: Category): Category {
    return model;
  }

  send(model: Partial<Category>): Partial<Category> {
    model.name = (model.name ?? '').trim();
    return model;
  }
}
