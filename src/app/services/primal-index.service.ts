import { Injectable } from '@angular/core';
import { NutritionData, PrimalIndexResult, RatingLevel } from '../models/product.model';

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

    // Zucker (sugars_100g): sehr strenger stufenloser Abzug bis -45
    const sugars = Math.max(0, nutrition.sugars_100g ?? 0);
    score -= Math.min(45, sugars * 2.5);

    // Gesättigte Fettsäuren (saturated-fat_100g): stufenloser Abzug bis -30
    const satFat = Math.max(0, nutrition['saturated-fat_100g'] ?? 0);
    score -= Math.min(30, satFat * 5);

    // Salz (salt_100g): stufenloser Abzug bis -25
    const salt = Math.max(0, nutrition.salt_100g ?? 0);
    score -= Math.min(25, salt * 15);

    // Energiedichte (energy-kcal_100g): Abzug ab 100 kcal/100g bis -20
    const kcal = Math.max(0, nutrition['energy-kcal_100g'] ?? 0);
    if (kcal > 100) {
      score -= Math.min(20, (kcal - 100) / 18);
    }

    // Zusatzstoffe (additives_n): -12 pro Zusatzstoff, max -40
    const additivesPenalty = Math.min(Math.max(additivesCount, 0) * 12, 40);
    score -= additivesPenalty;

    // NOVA-Verarbeitungsgrad (falls von OpenFoodFacts vorhanden)
    if (options?.novaGroup === 2) {
      score -= 10;
    } else if (options?.novaGroup === 3) {
      score -= 20;
    } else if (options?.novaGroup === 4) {
      score -= 35;
    }

    // Nutri-Score-Abzug bei schlechteren Klassen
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
