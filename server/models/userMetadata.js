const prisma = require("../utils/prisma");
const { CustomFieldDefinition } = require("./customFieldDefinition");

/**
 * @typedef {Object} UserMetadata
 * @property {Object} metadata - JSON object with field values
 */

const UserMetadata = {
  /**
   * Gets user's custom field values
   * @param {number} userId
   * @returns {Promise<Object>} Parsed metadata object
   */
  get: async function (userId) {
    try {
      const user = await prisma.users.findUnique({
        where: { id: Number(userId) },
        select: { metadata: true },
      });
      return JSON.parse(user?.metadata || "{}");
    } catch (error) {
      console.error("Error getting user metadata:", error.message);
      return {};
    }
  },

  /**
   * Gets combined field definitions with user values
   * @param {number} userId
   * @param {number|null} workspaceId - Filter by workspace context
   * @returns {Promise<Array>} Array of field definitions with current values
   */
  getWithDefinitions: async function (userId, workspaceId = null) {
    try {
      const fieldDefinitions = await CustomFieldDefinition.where(workspaceId);
      const metadata = await this.get(userId);

      return fieldDefinitions.map((field) => {
        const value = metadata[field.fieldName] || null;
        const options = field.options ? JSON.parse(field.options) : null;

        return {
          ...field,
          options,
          value,
          isDeprecated:
            value &&
            options &&
            Array.isArray(value)
              ? value.some((v) => !options.includes(v))
              : value && options
              ? !options.includes(value)
              : false,
        };
      });
    } catch (error) {
      console.error(
        "Error getting user metadata with definitions:",
        error.message
      );
      return [];
    }
  },

  /**
   * Validates a field value against field definition
   * @param {Object} fieldDefinition - The field definition
   * @param {any} value - The value to validate
   * @returns {any} Validated value
   * @throws {Error} If validation fails
   */
  validateFieldValue: function (fieldDefinition, value) {
    switch (fieldDefinition.fieldType) {
      case "text":
        if (value === null || value === undefined || value === "") return "";
        if (typeof value !== "string") {
          throw new Error("Text field value must be a string");
        }
        if (
          fieldDefinition.maxCharLimit &&
          value.length > fieldDefinition.maxCharLimit
        ) {
          throw new Error(
            `Value exceeds maximum length of ${fieldDefinition.maxCharLimit} characters`
          );
        }
        return String(value);

      case "dropdown":
        if (value === null || value === undefined || value === "") return null;
        const options = fieldDefinition.options
          ? JSON.parse(fieldDefinition.options)
          : [];
        // Allow deprecated values (per clarification) but validate type
        if (typeof value !== "string") {
          throw new Error("Dropdown value must be a string");
        }
        return String(value);

      case "multiselect":
        if (value === null || value === undefined || value === "") return null;
        if (!Array.isArray(value)) {
          throw new Error("Multiselect value must be an array");
        }
        // Allow deprecated values but ensure all are strings
        return value.map((v) => String(v));

      default:
        throw new Error(
          `Unknown field type: ${fieldDefinition.fieldType}`
        );
    }
  },

  /**
   * Updates user's custom field values (partial update)
   * @param {number} userId
   * @param {Object} fieldUpdates - Object with fieldName: value pairs
   * @param {Object} sessionUser - The user making the update (for permission checks)
   * @param {number|null} workspaceId - Current workspace context
   * @returns {Promise<{metadata: Object|null, updated: Array<string>, error: string|null}>}
   */
  update: async function (
    userId,
    fieldUpdates,
    sessionUser,
    workspaceId = null
  ) {
    try {
      const currentMetadata = await this.get(userId);
      const fieldDefs = await CustomFieldDefinition.where(workspaceId);

      const allowedUpdates = {};
      const updatedFields = [];
      const isAdmin = sessionUser?.role === "admin";
      const isSelf = sessionUser?.id === Number(userId);

      for (const [fieldName, value] of Object.entries(fieldUpdates)) {
        const fieldDef = fieldDefs.find((f) => f.fieldName === fieldName);

        // Skip unknown fields silently
        if (!fieldDef) continue;

        // Check permissions
        if (fieldDef.isAdminOnly && !isAdmin) {
          return {
            metadata: null,
            updated: [],
            error: `Field '${fieldName}' is admin-only`,
          };
        }

        // Non-admins can only edit their own fields
        if (!isAdmin && !isSelf) {
          return {
            metadata: null,
            updated: [],
            error: "Forbidden: Cannot edit another user's fields",
          };
        }

        // Validate value
        try {
          const validated = this.validateFieldValue(fieldDef, value);
          // Handle null/empty values (clear field)
          if (validated === null || validated === "") {
            // Remove field from metadata
            delete currentMetadata[fieldName];
          } else {
            allowedUpdates[fieldName] = validated;
          }
          updatedFields.push(fieldName);
        } catch (validationError) {
          return {
            metadata: null,
            updated: [],
            error: `Validation error for '${fieldName}': ${validationError.message}`,
          };
        }
      }

      // Merge updates
      const updatedMetadata = { ...currentMetadata, ...allowedUpdates };

      // Save to database
      await prisma.users.update({
        where: { id: Number(userId) },
        data: {
          metadata: JSON.stringify(updatedMetadata),
          lastUpdatedAt: new Date(),
        },
      });

      return { metadata: updatedMetadata, updated: updatedFields, error: null };
    } catch (error) {
      console.error("Error updating user metadata:", error.message);
      return { metadata: null, updated: [], error: error.message };
    }
  },

  /**
   * Updates a single field value
   * @param {number} userId
   * @param {string} fieldName
   * @param {any} value
   * @param {Object} sessionUser
   * @param {number|null} workspaceId
   * @returns {Promise<{value: any|null, error: string|null}>}
   */
  updateField: async function (
    userId,
    fieldName,
    value,
    sessionUser,
    workspaceId = null
  ) {
    const result = await this.update(
      userId,
      { [fieldName]: value },
      sessionUser,
      workspaceId
    );

    if (result.error) {
      return { value: null, error: result.error };
    }

    return {
      value: result.metadata ? result.metadata[fieldName] : null,
      error: null,
    };
  },

  /**
   * Deletes a specific field value (sets to null)
   * @param {number} userId
   * @param {string} fieldName
   * @param {Object} sessionUser
   * @param {number|null} workspaceId
   * @returns {Promise<{success: boolean, error: string|null}>}
   */
  deleteField: async function (
    userId,
    fieldName,
    sessionUser,
    workspaceId = null
  ) {
    try {
      const result = await this.update(
        userId,
        { [fieldName]: null },
        sessionUser,
        workspaceId
      );

      if (result.error) {
        return { success: false, error: result.error };
      }

      return { success: true, error: null };
    } catch (error) {
      console.error("Error deleting field value:", error.message);
      return { success: false, error: error.message };
    }
  },

  /**
   * Gets a single field value for a user
   * @param {number} userId
   * @param {string} fieldName
   * @returns {Promise<any|null>}
   */
  getFieldValue: async function (userId, fieldName) {
    try {
      const metadata = await this.get(userId);
      return metadata[fieldName] || null;
    } catch (error) {
      console.error("Error getting field value:", error.message);
      return null;
    }
  },
};

module.exports = { UserMetadata };
