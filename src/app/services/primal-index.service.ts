import { Injectable } from '@angular/core';
import { NutritionData, PrimalIndexResult } from '../models/product.model';

@Injectable({
  providedIn: 'root',
})
export class PrimalIndexService {
  /**
   * Calculates the Primal-Index (0-100) and rating level ('good' | 'medium' | 'poor').
   * TODO: Implement full scoring logic in Step 2.
   */
  calculateScore(_nutrition?: NutritionData | null, _additivesCount = 0): PrimalIndexResult {
    return { score: 50, ratingLevel: 'medium' };
  }
}
