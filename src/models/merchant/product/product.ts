import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { CustomValidators } from '@/validators/custom-validators';
import { Validators } from '@angular/forms';
import { InterceptModel } from 'cast-response';
import { ProductService } from '@/services/merchant/product.service';
import { ProductInterceptor } from '@/model-interceptors/merchant/product.interceptor';
import { ProductImage } from '@/models/merchant/product/product-image';

const { send, receive } = new ProductInterceptor();

// Property names are the column names of the "products" table
@InterceptModel({ send, receive })
export class Product extends BaseCrudModel<Product, ProductService> {
  override $$__service_name__$$: string = 'ProductService';
  declare name: string;
  declare description: string | null;
  declare price: number;
  declare category_id: number;
  declare stock_quantity: number;
  declare is_active: boolean;
  declare created_at: string;
  declare updated_at: string | null;
  declare row_version: number;

  // Read only
  declare category_name: string | null;

  // In display order: the first image is the main one
  declare images: ProductImage[];

  getName(): string {
    return this.name;
  }

  getMainImageUrl(): string | null {
    return this.images && this.images.length > 0 ? this.images[0].url : null;
  }

  buildForm() {
    const { name, description, price, category_id, stock_quantity, is_active } = this;

    return {
      name: [
        name,
        [Validators.required, Validators.maxLength(CustomValidators.defaultLengths.PRODUCT_NAME_MAX)],
      ],
      description: [
        description,
        [Validators.maxLength(CustomValidators.defaultLengths.DESCRIPTION_MAX)],
      ],
      price: [
        price ?? null,
        [
          Validators.required,
          Validators.min(0),
          Validators.max(CustomValidators.defaultLengths.MONEY_MAX),
        ],
      ],
      category_id: [category_id ?? null, [Validators.required]],
      stock_quantity: [stock_quantity ?? 0, [Validators.required, CustomValidators.pattern('INTEGER')]],
      is_active: [is_active !== undefined ? is_active : true],
    };
  }
}
