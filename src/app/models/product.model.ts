// Models: Shared types for Open Food Facts products and scanned products.
export type RatingLevel = 'good' | 'medium' | 'poor';

export interface NutritionData {
  'energy-kcal_100g'?: number;
  sugars_100g?: number;
  'saturated-fat_100g'?: number;
  salt_100g?: number;
}

export interface OpenFoodFactsProduct {
  code: string;
  product_name?: string;
  brands?: string;
  nutriscore_grade?: string;
  nova_group?: number;
  additives_n?: number;
  additives_tags?: string[];
  nutriments?: NutritionData;
}

export interface PrimalIndexResult {
  score: number;
  ratingLevel: RatingLevel;
}

export interface ScannedProduct {
  id?: string;
  barcode: string;
  product_name: string;
  brand?: string | null;
  score: number;
  rating_level: RatingLevel;
  nutriscore_grade?: string | null;
  additives_count: number;
  additives_tags?: string[] | null;
  nutrition_json?: NutritionData | null;
  user_note?: string | null;
  created_at?: string;
}
