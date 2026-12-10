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
}
