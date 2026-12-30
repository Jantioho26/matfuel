export interface CatalogFood {
  id: string;
  name: string;
  category: string | null;
  brand: string | null;
  serving_amount: number | null;
  serving_unit: string | null;
  calories: number | null;
  serving_weight_oz: number | null;
  image_url: string | null;
}