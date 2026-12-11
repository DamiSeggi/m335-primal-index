import { describe, it, expect } from 'vitest';
import { validateEan, isValidEan, computeCheckDigit } from './ean-validator';

describe('validateEan', () => {
  it('accepts valid EAN-13, UPC-A and EAN-8 codes', () => {
    expect(validateEan('4006381333931')).toEqual({ valid: true, normalized: '4006381333931' });
    expect(validateEan('012345678905')).toEqual({ valid: true, normalized: '012345678905' });
    expect(validateEan('96385074')).toEqual({ valid: true, normalized: '96385074' });
  });

  it('ignores spaces and hyphens', () => {
    expect(isValidEan('4006 3813 3393-1')).toBe(true);
  });

  it('rejects empty input', () => {
    expect(validateEan('  ')).toMatchObject({ valid: false, reason: 'empty' });
  });

  it('rejects non-numeric input', () => {
    expect(validateEan('400638133393X')).toMatchObject({ valid: false, reason: 'non-numeric' });
  });

  it('rejects wrong lengths', () => {
    expect(validateEan('12345')).toMatchObject({ valid: false, reason: 'length' });
    expect(validateEan('40063813339312')).toMatchObject({ valid: false, reason: 'length' });
  });

  it('rejects a wrong check digit', () => {
    expect(validateEan('4006381333932')).toMatchObject({ valid: false, reason: 'checksum' });
    expect(validateEan('7613034626845')).toMatchObject({ valid: false, reason: 'checksum' });
  });

  it('computeCheckDigit matches the known example', () => {
    expect(computeCheckDigit('400638133393')).toBe(1);
  });
});
