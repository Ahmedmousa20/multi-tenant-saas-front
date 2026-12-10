/**
 * @description Checks if given value is valid
 * @param value
 * Value to check for validity
 */
export function isValidValue(value: unknown): boolean {
  return typeof value === 'string'
    ? value.trim() !== ''
    : typeof value !== 'undefined' && value !== null;
}
