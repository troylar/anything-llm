/**
 * Custom field validation utilities
 */

const RESERVED_FIELD_NAMES = [
  "name",
  "bio",
  "id",
  "username",
  "role",
  "password",
  "suspended",
  "createdAt",
  "updatedAt",
  "metadata",
  "pfpFilename",
  "dailyMessageLimit",
  "seen_recovery_codes",
  "lastUpdatedAt",
];

const VALID_FIELD_TYPES = ["text", "dropdown", "multiselect"];

/**
 * Normalizes a display label into a valid field name
 * Converts to lowercase, replaces non-alphanumeric with underscores
 * @param {string} displayLabel - The user-facing label
 * @returns {string} Normalized field name (e.g., "User Role" -> "user_role")
 */
function normalizeFieldName(displayLabel = "") {
  if (typeof displayLabel !== "string") {
    throw new Error("Display label must be a string");
  }

  return displayLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

/**
 * Validates a field name
 * @param {string} fieldName - The field name to validate
 * @returns {boolean} True if valid
 * @throws {Error} If field name is invalid or reserved
 */
function validateFieldName(fieldName) {
  if (!fieldName || typeof fieldName !== "string") {
    throw new Error("Field name is required and must be a string");
  }

  // Check format (lowercase alphanumeric + underscores only)
  if (!/^[a-z0-9_]+$/.test(fieldName)) {
    throw new Error(
      "Field name must contain only lowercase letters, numbers, and underscores"
    );
  }

  // Check reserved names
  if (RESERVED_FIELD_NAMES.includes(fieldName)) {
    throw new Error(`Field name '${fieldName}' is reserved`);
  }

  return true;
}

/**
 * Validates a field type
 * @param {string} fieldType
 * @returns {boolean} True if valid
 * @throws {Error} If field type is invalid
 */
function validateFieldType(fieldType) {
  if (!fieldType || typeof fieldType !== "string") {
    throw new Error("Field type is required and must be a string");
  }

  if (!VALID_FIELD_TYPES.includes(fieldType)) {
    throw new Error(
      `Invalid field type. Must be one of: ${VALID_FIELD_TYPES.join(", ")}`
    );
  }

  return true;
}

/**
 * Validates field options for dropdown/multiselect
 * @param {string} fieldType
 * @param {Array<string>|null} options
 * @returns {boolean} True if valid
 * @throws {Error} If options are invalid
 */
function validateFieldOptions(fieldType, options) {
  if (fieldType === "dropdown" || fieldType === "multiselect") {
    if (!options || !Array.isArray(options)) {
      throw new Error(
        `${fieldType} fields must have an options array`
      );
    }

    if (options.length < 2) {
      throw new Error(
        `${fieldType} fields must have at least 2 options`
      );
    }

    // Check that all options are strings
    if (!options.every((opt) => typeof opt === "string")) {
      throw new Error("All options must be strings");
    }
  }

  return true;
}

/**
 * Validates max character limit for text fields
 * @param {number|null} maxCharLimit
 * @returns {boolean} True if valid
 * @throws {Error} If limit is invalid
 */
function validateMaxCharLimit(maxCharLimit) {
  if (maxCharLimit === null || maxCharLimit === undefined) {
    return true; // Null is valid (no limit)
  }

  const limit = Number(maxCharLimit);

  if (isNaN(limit)) {
    throw new Error("maxCharLimit must be a number");
  }

  if (limit < 1 || limit > 50000) {
    throw new Error("maxCharLimit must be between 1 and 50,000 characters");
  }

  return true;
}

/**
 * Validates workspace scope consistency
 * @param {boolean} isInstanceWide
 * @param {number|null} workspaceId
 * @returns {boolean} True if valid
 * @throws {Error} If scope configuration is invalid
 */
function validateWorkspaceScope(isInstanceWide, workspaceId) {
  if (isInstanceWide && workspaceId) {
    throw new Error(
      "Instance-wide fields cannot be scoped to a specific workspace (workspaceId must be null)"
    );
  }

  if (!isInstanceWide && !workspaceId) {
    throw new Error(
      "Workspace-specific fields must have a workspaceId"
    );
  }

  return true;
}

/**
 * Validates a field value against a field definition
 * @param {Object} fieldDefinition - The field definition
 * @param {any} value - The value to validate
 * @returns {any} The validated/normalized value
 * @throws {Error} If validation fails
 */
function validateFieldValue(fieldDefinition, value) {
  const { fieldType, maxCharLimit, options } = fieldDefinition;

  switch (fieldType) {
    case "text":
      // Allow empty string or null
      if (value === null || value === undefined || value === "") {
        return "";
      }

      if (typeof value !== "string") {
        throw new Error("Text field value must be a string");
      }

      // Check character limit
      if (maxCharLimit && value.length > maxCharLimit) {
        throw new Error(
          `Value exceeds maximum length of ${maxCharLimit} characters`
        );
      }

      return String(value);

    case "dropdown":
      // Allow null for clearing the field
      if (value === null || value === undefined || value === "") {
        return null;
      }

      if (typeof value !== "string") {
        throw new Error("Dropdown value must be a string");
      }

      // Parse options if JSON string
      const dropdownOptions =
        typeof options === "string" ? JSON.parse(options) : options;

      // Allow deprecated values (they just won't be in current options)
      // This is intentional per the data model specification
      return String(value);

    case "multiselect":
      // Allow null for clearing the field
      if (value === null || value === undefined || value === "") {
        return null;
      }

      if (!Array.isArray(value)) {
        throw new Error("Multiselect value must be an array");
      }

      // Validate all values are strings
      if (!value.every((v) => typeof v === "string" || typeof v === "number")) {
        throw new Error("All multiselect values must be strings");
      }

      // Allow deprecated values in the array
      return value.map((v) => String(v));

    default:
      throw new Error(`Unknown field type: ${fieldType}`);
  }
}

/**
 * Sanitizes a field value to prevent prompt injection
 * @param {any} value - The value to sanitize
 * @returns {string} Sanitized string value
 */
function sanitizeForPrompt(value) {
  if (value === null || value === undefined) {
    return "";
  }

  // Convert arrays to comma-separated strings
  if (Array.isArray(value)) {
    return value.map((v) => String(v)).join(", ");
  }

  // Convert to string and remove potential injection characters
  let sanitized = String(value);

  // Remove control characters and special prompt characters
  sanitized = sanitized
    .replace(/[\x00-\x1F\x7F]/g, "") // Remove control characters
    .replace(/[{}]/g, "") // Remove curly braces (variable syntax)
    .trim();

  return sanitized;
}

module.exports = {
  RESERVED_FIELD_NAMES,
  VALID_FIELD_TYPES,
  normalizeFieldName,
  validateFieldName,
  validateFieldType,
  validateFieldOptions,
  validateMaxCharLimit,
  validateWorkspaceScope,
  validateFieldValue,
  sanitizeForPrompt,
};
