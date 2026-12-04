import { Injectable } from '@angular/core';
import { NutritionData, PrimalIndexResult, RatingLevel } from '../models/product.model';

@Injectable({
  providedIn: 'root',
})
export class PrimalIndexService {
  calculateScore(nutrition?: NutritionData | null, additivesCount = 0): PrimalIndexResult {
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

    // Zucker (sugars_100g)
    const sugars = nutrition.sugars_100g ?? 0;
    if (sugars > 22.5) {
      score -= 25;
    } else if (sugars >= 10) {
      score -= 15;
    } else if (sugars >= 5) {
      score -= 5;
    }

    // Gesättigte Fettsäuren (saturated-fat_100g)
    const satFat = nutrition['saturated-fat_100g'] ?? 0;
    if (satFat > 5) {
      score -= 20;
    } else if (satFat >= 2) {
      score -= 10;
    }

    // Salz (salt_100g)
    const salt = nutrition.salt_100g ?? 0;
    if (salt > 1.5) {
      score -= 15;
    } else if (salt >= 0.6) {
      score -= 8;
    }

    // Zusatzstoffe (additives_n): -5 pro Zusatzstoff, max -25
    const additivesPenalty = Math.min(Math.max(additivesCount, 0) * 5, 25);
    score -= additivesPenalty;

    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
    const ratingLevel: RatingLevel =
      clampedScore >= 70 ? 'good' : clampedScore >= 40 ? 'medium' : 'poor';

    return { score: clampedScore, ratingLevel };
  }
}
