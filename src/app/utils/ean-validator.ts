// EAN validation (GS1): EAN-8, UPC-A (12) and EAN-13 incl. check digit.

export type EanValidation =
  | { valid: true; normalized: string }
  | { valid: false; reason: 'empty' | 'non-numeric' | 'length' | 'checksum'; message: string };

const ALLOWED_LENGTHS = [8, 12, 13];

/** Computes the GS1 check digit for the given body digits (without check digit). */
export function computeCheckDigit(bodyDigits: string): number {
  let sum = 0;
  // From the rightmost body digit: weight 3, then 1, alternating.
  for (let i = bodyDigits.length - 1, weight = 3; i >= 0; i--, weight = weight === 3 ? 1 : 3) {
    sum += Number(bodyDigits[i]) * weight;
  }
  return (10 - (sum % 10)) % 10;
}

export function validateEan(input: string): EanValidation {
  const normalized = input.replace(/[\s-]/g, '');

  if (!normalized) {
    return { valid: false, reason: 'empty', message: 'Please enter an EAN code.' };
  }
  if (!/^\d+$/.test(normalized)) {
    return { valid: false, reason: 'non-numeric', message: 'An EAN may only contain digits — please remove letters and symbols.' };
  }
  if (!ALLOWED_LENGTHS.includes(normalized.length)) {
    return {
      valid: false,
      reason: 'length',
      message: `An EAN must have 8, 12 or 13 digits — yours has ${normalized.length}.`,
    };
  }
  const expected = computeCheckDigit(normalized.slice(0, -1));
  if (expected !== Number(normalized[normalized.length - 1])) {
    return { valid: false, reason: 'checksum', message: 'Invalid check digit — please check your entry for typos.' };
  }

  return { valid: true, normalized };
}

export function isValidEan(input: string): boolean {
  return validateEan(input).valid;
}
