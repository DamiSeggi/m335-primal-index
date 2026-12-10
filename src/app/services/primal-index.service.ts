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
    if (options?.novaGroup === 2) {
      score -= 10;
    } else if (options?.novaGroup === 3) {
      score -= 20;
    } else if (options?.novaGroup === 4) {
      score -= 35;
    }

    // Nutri-Score: Deduction for poorer grades.
    const grade = options?.nutriscoreGrade?.toLowerCase();
    if (grade === 'c') {
      score -= 8;
    } else if (grade === 'd') {
      score -= 18;
    } else if (grade === 'e') {
      score -= 28;
    }

    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
    const ratingLevel: RatingLevel =
      clampedScore >= 75 ? 'good' : clampedScore >= 45 ? 'medium' : 'poor';

    return { score: clampedScore, ratingLevel };
  }
}
