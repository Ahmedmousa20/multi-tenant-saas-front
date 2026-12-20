import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { CustomValidators } from '@/validators/custom-validators';
import { Validators } from '@angular/forms';
import { InterceptModel } from 'cast-response';
import { ProductService } from '@/services/merchant/product.service';
import { ProductInterceptor } from '@/model-interceptors/merchant/product.interceptor';
import { ProductImage } from '@/models/merchant/product/product-image';

export interface ProductPriceTier {
  id?: number | null;
  quantity: number;
  price: number;
}

// A choice of the product (colour, size...) with its values. At most two per product.
export interface ProductOption {
  name: string;
  values: ProductOptionValue[];
}

export interface ProductOptionValue {
  value: string;
  // #rrggbb for a colour, null otherwise
  color_hex: string | null;
  // File names of product images; the first one is the main photo of the value (shown as the swatch on the storefront)
  images: string[];
}

// One combination of the option values ("أحمر / XL")
export interface ProductVariant {
  id: number | null;
  // One value per option, in the order of the options
  values: string[];
  // null = the product price
  price: number | null;
  stock_quantity: number;
  // One of the product images (its file name)
  image_file_name: string | null;
  // Read only
  image_url?: string | null;
  name?: string | null;
  is_active: boolean;
}

const { send, receive } = new ProductInterceptor();

// Property names are the column names of the "products" table
@InterceptModel({ send, receive })
export class Product extends BaseCrudModel<Product, ProductService> {
  override $$__service_name__$$: string = 'ProductService';
  declare name: string;
  declare description: string | null;
  declare sku: string | null;
  declare price: number;
  // What one piece costs the store
  declare unit_cost: number;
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

  // Quantity packages: quantity pieces for price in total
  declare price_tiers: ProductPriceTier[];

  // Colour, size...; when there are variants, stock_quantity is their total (set by the API)
  declare options: ProductOption[];
  declare variants: ProductVariant[];

  getName(): string {
    return this.name;
  }

  getMainImageUrl(): string | null {
    return this.images && this.images.length > 0 ? this.images[0].url : null;
  }

  buildForm() {
    const { name, description, sku, price, unit_cost, category_id, stock_quantity, is_active } = this;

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
      sku: [sku ?? null, [Validators.maxLength(64)]],
      unit_cost: [
        unit_cost ?? 0,
        [Validators.min(0), Validators.max(CustomValidators.defaultLengths.MONEY_MAX)],
      ],
      category_id: [category_id ?? null, [Validators.required]],
      stock_quantity: [stock_quantity ?? 0, [Validators.required, CustomValidators.pattern('INTEGER')]],
      is_active: [is_active !== undefined ? is_active : true],
    };
  }
}
