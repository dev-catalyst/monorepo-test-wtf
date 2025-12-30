// Utility for converting bet amounts between display and API formats

/**
 * Convert display amount to API format (micro units)
 * AmountConverter.toAPI(1.00)    // Returns: 1000000
 *
 * Convert API format (micro units) to display amount
 * AmountConverter.toDisplay(1000000)   // Returns: 1.00
 */
export class AmountConverter {
  private static readonly MICRO_UNIT_MULTIPLIER = 1_000_000;

  /**
   * Maximum display amount that can be safely converted to micro units
   * without losing precision.
   *
   * When converting a display amount to the API format, we multiply by
   * MICRO_UNIT_MULTIPLIER (1_000_000). JavaScript numbers are IEEE‑754
   * doubles, and only integers up to Number.MAX_SAFE_INTEGER
   * (9007199254740991) can be represented exactly.
   *
   * This constant is computed as:
   *   Math.floor(Number.MAX_SAFE_INTEGER / MICRO_UNIT_MULTIPLIER)
   *
   * so that:
   *   MAX_SAFE_AMOUNT * MICRO_UNIT_MULTIPLIER <= Number.MAX_SAFE_INTEGER
   *
   * If a larger display amount were allowed, the intermediate
   * multiplication in toAPI could exceed the safe integer range and the
   * resulting micro‑unit value might be rounded incorrectly, causing
   * silent precision loss. The guard in toAPI throws instead of allowing
   * such potentially inaccurate conversions.
   */
  private static readonly MAX_SAFE_AMOUNT = Math.floor(
    Number.MAX_SAFE_INTEGER / AmountConverter.MICRO_UNIT_MULTIPLIER,
  );

  // Convert display amount to API format (micro units)
  static toAPI(displayAmount: number): number {
    if (isNaN(displayAmount)) {
      throw new Error(
        `Invalid amount: expected a number, got ${typeof displayAmount}`,
      );
    }

    if (displayAmount < 0) {
      throw new Error(
        `Invalid amount: ${displayAmount}. Amount cannot be negative`,
      );
    }

    if (displayAmount > this.MAX_SAFE_AMOUNT) {
      throw new Error(
        `Amount ${displayAmount} exceeds maximum safe value of ${this.MAX_SAFE_AMOUNT}`,
      );
    }

    // Convert to micro units and round to avoid floating point precision issues
    return Math.round(displayAmount * this.MICRO_UNIT_MULTIPLIER);
  }

  // Convert API format (micro units) to display amount
  static toDisplay(microUnits: number): number {
    if (isNaN(microUnits)) {
      throw new Error(
        `Invalid micro units: expected a number, got ${typeof microUnits}`,
      );
    }

    if (microUnits < 0) {
      throw new Error(
        `Invalid micro units: ${microUnits}. Amount cannot be negative`,
      );
    }

    if (!Number.isInteger(microUnits)) {
      throw new Error(
        `Invalid micro units: ${microUnits}. Must be an integer value`,
      );
    }

    // Convert from micro units to display format
    const displayAmount = microUnits / this.MICRO_UNIT_MULTIPLIER;

    // Round to avoid floating point precision issues (max 6 decimal places)
    return parseFloat(displayAmount.toFixed(6));
  }

  /**
   * Format display amount as currency string
   * AmountConverter.formatCurrency(1.00)  // "$1.00"
   */
  static formatCurrency(
    displayAmount: number,
    currency = 'USD',
    locale = 'en-US',
  ): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(displayAmount);
  }
}
