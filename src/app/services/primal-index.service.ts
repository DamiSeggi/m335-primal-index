import { Injectable } from '@angular/core';
import { NutritionData, PrimalIndexResult, RatingLevel } from '../models/product.model';

// PrimalIndexService: Calculates the Primal Index score from nutrition data.
@Injectable({
  providedIn: 'root',
})
export class PrimalIndexService {
  calculateScore(
    nutrition?: NutritionData | null,
    additivesCount = 0,
    options?: { novaGroup?: number; nutriscoreGrade?: string }
  ): PrimalIndexResult {
    const hasNutrition =
      nutrition &&
      (nutrition.sugars_100g !== undefined ||
        nutrition['saturated-fat_100g'] !== undefined ||
        nutrition.salt_100g !== undefined ||
        nutrition['energy-kcal_100g'] !== undefined);

    if (!hasNutrition) {
      return { score: 50, ratingLevel: 'medium' };
    }

    let score = 100;

    // Sugar (sugars_100g): Continuous deduction up to -45.
    const sugars = Math.max(0, nutrition.sugars_100g ?? 0);
    score -= Math.min(45, sugars * 2.5);

    // Saturated fat (saturated-fat_100g): Continuous deduction up to -30.
    const satFat = Math.max(0, nutrition['saturated-fat_100g'] ?? 0);
    score -= Math.min(30, satFat * 5);

    // Salt (salt_100g): Continuous deduction up to -25.
    const salt = Math.max(0, nutrition.salt_100g ?? 0);
    score -= Math.min(25, salt * 15);

    // Energy density (energy-kcal_100g): Deduction from 100 kcal/100g up to -20.
    const kcal = Math.max(0, nutrition['energy-kcal_100g'] ?? 0);
    if (kcal > 100) {
      score -= Math.min(20, (kcal - 100) / 18);
    }

    // Additives (additives_n): -12 per additive, max -40.
    const additivesPenalty = Math.min(Math.max(additivesCount, 0) * 12, 40);
    score -= additivesPenalty;

    // NOVA: Processing level (if provided by Open Food Facts).
    const novaDeductions: Record<number, number> = { 2: 10, 3: 20, 4: 35 };
    score -= novaDeductions[options?.novaGroup ?? 0] ?? 0;

    // Nutri-Score: Deduction for poorer grades.
    const gradeDeductions: Record<string, number> = { c: 8, d: 18, e: 28 };
    const grade = options?.nutriscoreGrade?.toLowerCase() ?? '';
    score -= gradeDeductions[grade] ?? 0;

    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
    const ratingLevel: RatingLevel =
      clampedScore >= 75 ? 'good' : clampedScore >= 45 ? 'medium' : 'poor';

    return { score: clampedScore, ratingLevel };
  }
}
