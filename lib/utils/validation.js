export const isEmptyValue = (value) => {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
};

/**
 * Validate required fields on a data object.
 * @param {Record<string, any>} data
 * @param {Array<string>|Record<string, string|((v:any)=>boolean)>} required
 *  - Array of field names, or map of fieldName -> custom message or predicate returning boolean
 * @returns {{ isValid: boolean, errors: Record<string, string> }}
 */
export const validateRequiredFields = (data, required) => {
  const errors = {};

  if (Array.isArray(required)) {
    required.forEach((field) => {
      const value = data?.[field];
      if (isEmptyValue(value)) {
        errors[field] = `${toLabel(field)} is required`;
      }
    });
  } else if (required && typeof required === "object") {
    Object.entries(required).forEach(([field, rule]) => {
      const value = data?.[field];
      if (typeof rule === "function") {
        const ok = rule(value);
        if (!ok) errors[field] = `${toLabel(field)} is required`;
      } else {
        if (isEmptyValue(value)) errors[field] = String(rule || `${toLabel(field)} is required`);
      }
    });
  }

  return { isValid: Object.keys(errors).length === 0, errors };
};

const toLabel = (key) =>
  key
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
