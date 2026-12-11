import { describe, it, expect } from 'vitest';
import { PrimalIndexService } from './primal-index.service';

describe('PrimalIndexService', () => {
  const service = new PrimalIndexService();

  it('falls back to 50 (medium) without nutrition data', () => {
    expect(service.calculateScore(null, 0)).toEqual({ score: 50, ratingLevel: 'medium' });
    expect(service.calculateScore({}, 0)).toEqual({ score: 50, ratingLevel: 'medium' });
  });

  it('deducts sugar and additives from 100', () => {
    // 4 g sugar * 2.5 = -10, 1 additive = -12 -> 78 (good)
    const result = service.calculateScore({ sugars_100g: 4 }, 1);
    expect(result).toEqual({ score: 78, ratingLevel: 'good' });
  });

  it('applies NOVA and Nutri-Score deductions', () => {
    // 100 - 20 (NOVA 3) - 18 (grade D) = 62 (medium)
    const result = service.calculateScore({ sugars_100g: 0 }, 0, { novaGroup: 3, nutriscoreGrade: 'd' });
    expect(result).toEqual({ score: 62, ratingLevel: 'medium' });
  });

  it('clamps the score to 0', () => {
    const result = service.calculateScore({ sugars_100g: 100, salt_100g: 100 }, 10, { novaGroup: 4, nutriscoreGrade: 'e' });
    expect(result).toEqual({ score: 0, ratingLevel: 'poor' });
  });
});
