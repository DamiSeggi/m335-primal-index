import { describe, it, expect } from 'vitest';
import { isValidNutriscoreGrade, nutriscoreColor } from './nutriscore';

describe('nutriscore', () => {
  it('recognises grades a–e case-insensitively', () => {
    expect(isValidNutriscoreGrade('a')).toBe(true);
    expect(isValidNutriscoreGrade('E')).toBe(true);
    expect(isValidNutriscoreGrade('f')).toBe(false);
    expect(isValidNutriscoreGrade(null)).toBe(false);
    expect(isValidNutriscoreGrade(undefined)).toBe(false);
  });

  it('returns the official color per grade and a default otherwise', () => {
    expect(nutriscoreColor('a')).toBe('#038141');
    expect(nutriscoreColor('D')).toBe('#ee8100');
    expect(nutriscoreColor('e')).toBe('#e63e11');
    expect(nutriscoreColor('x')).toBe('#6b7280');
    expect(nutriscoreColor(null)).toBe('#6b7280');
  });
});
