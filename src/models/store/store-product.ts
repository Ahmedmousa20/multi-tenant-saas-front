// A product as the public storefront sees it (the API never sends the stock quantity here).
// Property names are the column names of the "products" table.
export class StoreProduct {
  declare id: number;
  declare name: string;
  declare description: string | null;
  declare price: number;
  declare category_id: number;
  declare category_name: string | null;
  // The main image
  declare image_url: string | null;
  // All the images in display order
  declare images: string[];
  // Quantity packages: quantity pieces for price in total, ordered by quantity
  declare price_tiers?: StorePriceTier[];
  // Colour, size...: the choices of the product (empty = none)
  declare options?: StoreProductOption[];
  // The combinations on sale (when the product has options, one must be chosen)
  declare variants?: StoreProductVariant[];
}

export interface StoreProductOption {
  name: string;
  // images: photo addresses of the value; the first one is its main photo
  values: { value: string; color_hex: string | null; images: string[] }[];
}

export interface StoreProductVariant {
  id: number;
  // One value per option, in the order of the options
  values: string[];
  // The price of one piece of this variant
  price: number;
  image_url: string | null;
}

export interface StorePriceTier {
  quantity: number;
  price: number;
}
