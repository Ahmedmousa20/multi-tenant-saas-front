import { StoreCategory } from '@/services/store/store-product.service';

// Categories go up to three levels: main category > sub category > third level.
// A product sits on the last level; a category shows the products of every category under it.

export function mainCategories(categories: StoreCategory[]): StoreCategory[] {
  return categories.filter((category) => category.parent_id === null);
}

// The categories right under one category
export function subCategories(categories: StoreCategory[], parentId: number | null): StoreCategory[] {
  return parentId === null ? [] : categories.filter((category) => category.parent_id === parentId);
}

// The category and the ones above it, from the main category down: [main, sub, third]
export function categoryPath(categories: StoreCategory[], categoryId: number | null): StoreCategory[] {
  const path: StoreCategory[] = [];
  let category = categories.find((item) => item.id === categoryId);
  while (category && path.length < 3) {
    path.unshift(category);
    const parentId = category.parent_id;
    category = parentId === null ? undefined : categories.find((item) => item.id === parentId);
  }
  return path;
}

// The main category a category belongs to (itself for a main category)
export function mainCategoryOf(categories: StoreCategory[], categoryId: number | null): StoreCategory | null {
  return categoryPath(categories, categoryId)[0] ?? null;
}
