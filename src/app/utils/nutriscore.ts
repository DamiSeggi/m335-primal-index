// Nutri-Score: Valid grades (a–e) and their official colors.

const GRADE_COLORS: Record<string, string> = {
  a: '#038141',
  b: '#85bb2f',
  c: '#d9a400',
  d: '#ee8100',
  e: '#e63e11',
};

const DEFAULT_COLOR = '#6b7280';

export function isValidNutriscoreGrade(grade?: string | null): boolean {
  return grade?.toLowerCase() ? grade.toLowerCase() in GRADE_COLORS : false;
}

export function nutriscoreColor(grade?: string | null): string {
  return GRADE_COLORS[grade?.toLowerCase() ?? ''] ?? DEFAULT_COLOR;
}
