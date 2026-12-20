// GET /store-settings: the store's look on the storefront
export interface StoreSettings {
  // The cover picture of the storefront home page; null = the default cover in the brand colour
  hero_image_url: string | null;
  // The cover sizes the API accepts (pixels)
  hero_min_width: number;
  hero_min_height: number;
  hero_recommended_width: number;
  hero_recommended_height: number;
}
