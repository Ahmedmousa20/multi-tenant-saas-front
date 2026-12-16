import { ModelInterceptorContract } from 'cast-response';
import { Product } from '@/models/merchant/product/product';
import { emptyStringsToNull } from '@/utils/general-helper';

export class ProductInterceptor implements ModelInterceptorContract<Product> {
  receive(model: Product): Product {
    model.images = model.images ?? [];
    model.price_tiers = model.price_tiers ?? [];
    return model;
  }

  send(model: Partial<Product>): Partial<Product> {
    emptyStringsToNull(model);
    model.price = Number(model.price ?? 0);
    model.stock_quantity = Number(model.stock_quantity ?? 0);
    model.unit_cost = Number(model.unit_cost ?? 0);
    model.price_tiers = (model.price_tiers ?? []).map((tier) => ({
      quantity: Number(tier.quantity),
      price: Number(tier.price),
    }));
    model.category_id = Number(model.category_id);
    // The API reads the stored file names, in display order
    model.images = (model.images ?? []).map((image) => ({
      id: image.id ?? null,
      file_name: image.file_name,
      url: null,
    }));
    return model;
  }
}
