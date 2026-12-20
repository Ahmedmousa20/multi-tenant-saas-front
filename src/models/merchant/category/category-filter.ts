export class CategoryFilter {
  declare name: string | null;
  declare is_active: boolean | null;
  // The sub categories of one main category
  declare parent_id: number | null;
  // true = main categories only
  declare main_only: boolean | null;
}
