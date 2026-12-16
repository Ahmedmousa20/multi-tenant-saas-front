export class ProductFilter {
  declare name: string | null;
  declare category_id: number | null;
  declare is_active: boolean | null;
  // The name or the SKU
  declare search?: string | null;
}
