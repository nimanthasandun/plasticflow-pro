/**
 * Format a number as Sri Lankan Rupees (LKR)
 * @param amount - The numeric amount to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted currency string with Rs. prefix
 */
export function formatCurrency(amount: number, decimals: number = 2): string {
    return `Rs. ${amount.toFixed(decimals)}`;
}

/**
 * Format a number as Sri Lankan Rupees with locale-specific formatting
 * @param amount - The numeric amount to format
 * @returns Formatted currency string with Rs. prefix and thousand separators
 */
export function formatCurrencyLocale(amount: number): string {
    return `Rs. ${amount.toLocaleString()}`;
}
