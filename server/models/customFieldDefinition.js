const prisma = require("../utils/prisma");

/**
 * @typedef {Object} CustomFieldDefinition
 * @property {number} id - The ID of the custom field definition
 * @property {string} fieldName - Internal field identifier (normalized)
 * @property {string} displayLabel - User-facing label
 * @property {string} fieldType - One of: text, dropdown, multiselect
 * @property {Array<string>|null} options - Available options for dropdown/multiselect
 * @property {string|null} defaultValue - Default value for new users
 * @property {number|null} maxCharLimit - Character limit for text fields
 * @property {boolean} isAdminOnly - Whether only admins can edit
 * @property {boolean} isInstanceWide - Whether field is instance-wide
 * @property {number|null} workspaceId - Workspace ID if workspace-specific
 */

const CustomFieldDefinition = {
  VALID_TYPES: ["text", "dropdown", "multiselect"],
  RESERVED_NAMES: [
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
  ],

  writable: [
    "displayLabel",
    "fieldType",
    "options",
    "defaultValue",
    "maxCharLimit",
    "isAdminOnly",
    "isInstanceWide",
    "workspaceId",
  ],

  /**
   * Normalizes a display label into a valid field name
   * @param {string} displayLabel - The user-facing label
   * @returns {string} Normalized field name
   */
  normalizeFieldName: function (displayLabel = "") {
    return displayLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  },

  /**
   * Validates a field name
   * @param {string} fieldName - The field name to validate
   * @returns {boolean}
   * @throws {Error} If field name is invalid or reserved
   */
  validateFieldName: function (fieldName) {
    if (!/^[a-z0-9_]+$/.test(fieldName)) {
      throw new Error(
        "Field name must contain only lowercase letters, numbers, and underscores"
      );
    }
    if (this.RESERVED_NAMES.includes(fieldName)) {
      throw new Error(`Field name '${fieldName}' is reserved`);
    }
    return true;
  },

  /**
   * Creates a new custom field definition
   * @param {{ displayLabel: string, fieldType: string, fieldName?: string, options?: Array<string>, defaultValue?: string, maxCharLimit?: number, isAdminOnly?: boolean, isInstanceWide?: boolean, workspaceId?: number }} data - Field data
   * @returns {Promise<{field: Object|null, error: string|null}>}
   */
  create: async function (data) {
    try {
      // Validation
      if (!data.displayLabel || !data.fieldType) {
        throw new Error("Display label and field type are required");
      }

      // Validate field type
      if (!this.VALID_TYPES.includes(data.fieldType)) {
        throw new Error(
          `Invalid field type. Must be one of: ${this.VALID_TYPES.join(", ")}`
        );
      }

      // Generate field name if not provided
      const fieldName =
        data.fieldName || this.normalizeFieldName(data.displayLabel);
      this.validateFieldName(fieldName);

      // Validate options for dropdown/multiselect
      if (
        (data.fieldType === "dropdown" || data.fieldType === "multiselect") &&
        (!data.options || data.options.length < 2)
      ) {
        throw new Error(
          "Dropdown and multiselect fields must have at least 2 options"
        );
      }

      // Validate maxCharLimit
      if (data.maxCharLimit !== undefined && data.maxCharLimit !== null) {
        const limit = Number(data.maxCharLimit);
        if (isNaN(limit) || limit < 1 || limit > 50000) {
          throw new Error(
            "maxCharLimit must be between 1 and 50000 characters"
          );
        }
      }

      // Validate workspace scope consistency
      if (data.isInstanceWide && data.workspaceId) {
        throw new Error(
          "Instance-wide fields cannot be scoped to a specific workspace"
        );
      }
      if (!data.isInstanceWide && !data.workspaceId) {
        throw new Error(
          "Workspace-specific fields must have a workspaceId"
        );
      }

      // Serialize options array to JSON string
      const optionsJson =
        data.options && Array.isArray(data.options)
          ? JSON.stringify(data.options)
          : null;

      // Create field definition
      const field = await prisma.user_custom_field_definitions.create({
        data: {
          fieldName,
          displayLabel: data.displayLabel,
          fieldType: data.fieldType,
          options: optionsJson,
          defaultValue: data.defaultValue || null,
          maxCharLimit: data.maxCharLimit || null,
          isAdminOnly:
            data.isAdminOnly !== undefined ? data.isAdminOnly : false,
          isInstanceWide:
            data.isInstanceWide !== undefined ? data.isInstanceWide : true,
          workspaceId: data.workspaceId || null,
          updatedAt: new Date(),
        },
      });

      return { field, error: null };
    } catch (error) {
      console.error("FAILED TO CREATE CUSTOM FIELD.", error.message);

      // Handle Prisma unique constraint errors
      if (error.code === "P2002" && error.meta?.target?.includes("fieldName")) {
        const fieldName = data.fieldName || this.normalizeFieldName(data.displayLabel);
        return {
          field: null,
          error: `A custom field with the name '${fieldName}' already exists. Please choose a different name.`,
        };
      }

      return { field: null, error: error.message };
    }
  },

  /**
   * Gets a custom field definition by ID
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  get: async function (id = null) {
    try {
      if (!id) return null;
      const field = await prisma.user_custom_field_definitions.findUnique({
        where: { id: Number(id) },
      });
      return field || null;
    } catch (error) {
      console.error(error.message);
      return null;
    }
  },

  /**
   * Gets a custom field definition by field name
   * @param {string} fieldName
   * @returns {Promise<Object|null>}
   */
  getByFieldName: async function (fieldName = null) {
    try {
      if (!fieldName) return null;
      const field = await prisma.user_custom_field_definitions.findUnique({
        where: { fieldName: String(fieldName) },
      });
      return field || null;
    } catch (error) {
      console.error(error.message);
      return null;
    }
  },

  /**
   * Gets all custom field definitions (with optional workspace filter)
   * @param {number|null} workspaceId - If provided, returns instance-wide + workspace-specific fields
   * @returns {Promise<Array>}
   */
  where: async function (workspaceId = null) {
    try {
      const where = workspaceId
        ? { OR: [{ isInstanceWide: true }, { workspaceId: Number(workspaceId) }] }
        : { isInstanceWide: true };

      return await prisma.user_custom_field_definitions.findMany({
        where,
        orderBy: { createdAt: "asc" },
      });
    } catch (error) {
      console.error(error.message);
      return [];
    }
  },

  /**
   * Updates a custom field definition
   * @param {number} id
   * @param {Object} updates
   * @returns {Promise<{success: boolean, error: string|null}>}
   */
  update: async function (id, updates = {}) {
    try {
      if (!id) throw new Error("No field id provided for update");

      const currentField = await this.get(id);
      if (!currentField) {
        return { success: false, error: "Custom field not found" };
      }

      // Filter writable fields
      const validUpdates = {};
      Object.entries(updates).forEach(([key, value]) => {
        if (this.writable.includes(key)) {
          validUpdates[key] = value;
        }
      });

      if (Object.keys(validUpdates).length === 0) {
        return { success: false, error: "No valid updates applied" };
      }

      // Validate field type if being updated
      if (
        validUpdates.fieldType &&
        !this.VALID_TYPES.includes(validUpdates.fieldType)
      ) {
        return {
          success: false,
          error: `Invalid field type. Must be one of: ${this.VALID_TYPES.join(", ")}`,
        };
      }

      // Serialize options if provided
      if (
        validUpdates.options !== undefined &&
        validUpdates.options !== null
      ) {
        if (Array.isArray(validUpdates.options)) {
          validUpdates.options = JSON.stringify(validUpdates.options);
        }
      }

      // Validate workspace scope consistency
      if (validUpdates.isInstanceWide && validUpdates.workspaceId) {
        return {
          success: false,
          error:
            "Instance-wide fields cannot be scoped to a specific workspace",
        };
      }

      await prisma.user_custom_field_definitions.update({
        where: { id: Number(id) },
        data: { ...validUpdates, updatedAt: new Date() },
      });

      return { success: true, error: null };
    } catch (error) {
      console.error(error.message);

      // Handle Prisma unique constraint errors
      if (error.code === "P2002" && error.meta?.target?.includes("fieldName")) {
        return {
          success: false,
          error: `A custom field with this name already exists. Please choose a different name.`,
        };
      }

      return { success: false, error: error.message };
    }
  },

  /**
   * Deletes a custom field definition
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  delete: async function (id = null) {
    try {
      if (!id) return false;
      await prisma.user_custom_field_definitions.delete({
        where: { id: Number(id) },
      });
      // Note: Metadata cleanup from users.metadata can be done via background job
      return true;
    } catch (error) {
      console.error(error.message);
      return false;
    }
  },
};

module.exports = { CustomFieldDefinition };
