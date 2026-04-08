import crypto from "crypto";

const ALPHANUMERIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Generate a random alphanumeric SKU.
 * @param {number} length - Desired length (8-12 recommended)
 * @returns {string} SKU string
 */
export function generateRandomSku(length = 10) {
  const charsLength = ALPHANUMERIC.length;
  const bytes = crypto.randomBytes(length);
  let sku = "";

  for (let i = 0; i < length; i++) {
    const index = bytes[i] % charsLength;
    sku += ALPHANUMERIC[index];
  }

  return sku;
}

/**
 * Validate SKU format.
 * @param {string} value
 * @param {Object} options
 * @param {number} options.minLength
 * @param {number} options.maxLength
 * @returns {boolean}
 */
export function isSkuValid(value, { minLength = 8, maxLength = 12 } = {}) {
  if (!value) return false;
  const trimmed = value.toString().trim();
  return (
    /^[A-Z0-9]+$/.test(trimmed) &&
    trimmed.length >= minLength &&
    trimmed.length <= maxLength
  );
}

/**
 * Normalize a SKU to uppercase alphanumeric and validate length.
 * Returns null if invalid.
 * @param {string} value
 * @param {Object} options
 * @param {number} options.minLength
 * @param {number} options.maxLength
 * @returns {string|null}
 */
export function normalizeSku(value, { minLength = 8, maxLength = 12 } = {}) {
  if (!value) return null;
  const cleaned = value.toString().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return isSkuValid(cleaned, { minLength, maxLength }) ? cleaned : null;
}

/**
 * Generate a unique SKU, ensuring no collision in the provided table.
 * @param {Object} options
 * @param {Object} options.supabaseClient - Supabase client instance
 * @param {string} [options.table="listings"] - Table to check uniqueness against
 * @param {string} [options.column="sku"] - Column to check uniqueness against
 * @param {number} [options.minLength=8] - Minimum SKU length
 * @param {number} [options.maxLength=12] - Maximum SKU length
 * @param {number} [options.maxAttempts=5] - Maximum attempts for uniqueness
 * @returns {Promise<string>} Unique SKU
 */
export async function generateUniqueSku({
  supabaseClient,
  table = "listings",
  column = "sku",
  minLength = 8,
  maxLength = 12,
  maxAttempts = 5,
} = {}) {
  if (!supabaseClient) {
    throw new Error("supabaseClient is required to generate unique SKU");
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const length =
      Math.floor(Math.random() * (maxLength - minLength + 1)) + minLength;
    const candidate = generateRandomSku(length);

    const { data, error } = await supabaseClient
      .from(table)
      .select(column)
      .eq(column, candidate)
      .limit(1);

    if (error) {
      throw new Error(`Failed to verify SKU uniqueness: ${error.message}`);
    }

    if (!data || data.length === 0) {
      return candidate;
    }
  }

  throw new Error("Unable to generate a unique SKU after multiple attempts");
}

export default {
  generateRandomSku,
  generateUniqueSku,
  isSkuValid,
  normalizeSku,
};
