import { API_BASE } from "@/utils/constants";
import { baseHeaders } from "@/utils/request";

/**
 * @typedef {Object} CustomFieldDefinition
 * @property {number|null} id - The ID of the custom field definition
 * @property {string} fieldName - The normalized field name (snake_case)
 * @property {string} displayLabel - The human-readable field label
 * @property {string} fieldType - The field type (text, dropdown, multiselect)
 * @property {Array<string>|null} options - Available options for dropdown/multiselect
 * @property {string|null} defaultValue - Default value for the field
 * @property {number|null} maxCharLimit - Maximum character limit for text fields
 * @property {boolean} isAdminOnly - Whether only admins can edit this field
 * @property {boolean} isInstanceWide - Whether field is instance-wide or workspace-specific
 * @property {number|null} workspaceId - The workspace ID for workspace-specific fields
 */

const CustomField = {
  /**
   * Get all custom field definitions
   * @param {number|null} workspaceId - Optional workspace ID to filter fields
   * @returns {Promise<{fields: CustomFieldDefinition[], success: boolean}>} - An array of custom field definitions
   */
  getAll: async function (workspaceId = null) {
    try {
      const params = workspaceId ? `?workspaceId=${workspaceId}` : "";
      return await fetch(`${API_BASE}/admin/custom-fields${params}`, {
        method: "GET",
        headers: baseHeaders(),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error fetching custom fields:", error);
          return { fields: [], success: false };
        });
    } catch (error) {
      console.error("Error fetching custom fields:", error);
      return { fields: [], success: false };
    }
  },

  /**
   * Get a single custom field definition by ID
   * @param {number} id - The ID of the custom field definition
   * @returns {Promise<{field: CustomFieldDefinition|null, success: boolean}>} - The custom field definition
   */
  get: async function (id) {
    try {
      if (!id) {
        return { field: null, success: false, error: "ID is required" };
      }
      return await fetch(`${API_BASE}/admin/custom-fields/${id}`, {
        method: "GET",
        headers: baseHeaders(),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error fetching custom field:", error);
          return { field: null, success: false, error };
        });
    } catch (error) {
      console.error("Error fetching custom field:", error);
      return { field: null, success: false, error };
    }
  },

  /**
   * Create a new custom field definition
   * @param {object} data - The field data to create
   * @param {string} data.displayLabel - The human-readable field label
   * @param {string} data.fieldType - The field type (text, dropdown, multiselect)
   * @param {Array<string>} data.options - Available options for dropdown/multiselect
   * @param {string} data.defaultValue - Default value for the field
   * @param {number} data.maxCharLimit - Maximum character limit for text fields
   * @param {boolean} data.isAdminOnly - Whether only admins can edit this field
   * @param {boolean} data.isInstanceWide - Whether field is instance-wide or workspace-specific
   * @param {number} data.workspaceId - The workspace ID for workspace-specific fields
   * @returns {Promise<{success: boolean, field: CustomFieldDefinition|null, error: string|null}>} - The created field or error
   */
  create: async function (data = {}) {
    try {
      return await fetch(`${API_BASE}/admin/custom-fields`, {
        method: "POST",
        headers: baseHeaders(),
        body: JSON.stringify(data),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error creating custom field:", error);
          return { success: false, field: null, error };
        });
    } catch (error) {
      console.error("Error creating custom field:", error);
      return { success: false, field: null, error };
    }
  },

  /**
   * Update an existing custom field definition
   * @param {number} id - The ID of the custom field definition to update
   * @param {object} updates - The field data to update
   * @returns {Promise<{success: boolean, error: string|null}>} - Success status or error
   */
  update: async function (id, updates = {}) {
    try {
      if (!id) {
        return { success: false, error: "ID is required" };
      }
      return await fetch(`${API_BASE}/admin/custom-fields/${id}`, {
        method: "PUT",
        headers: baseHeaders(),
        body: JSON.stringify(updates),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error updating custom field:", error);
          return { success: false, error };
        });
    } catch (error) {
      console.error("Error updating custom field:", error);
      return { success: false, error };
    }
  },

  /**
   * Delete a custom field definition
   * @param {number} id - The ID of the custom field definition to delete
   * @returns {Promise<{success: boolean, error: string|null}>} - Success status or error
   */
  delete: async function (id = null) {
    try {
      if (id === null) {
        return { success: false, error: "ID is required" };
      }
      return await fetch(`${API_BASE}/admin/custom-fields/${id}`, {
        method: "DELETE",
        headers: baseHeaders(),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error deleting custom field:", error);
          return { success: false, error };
        });
    } catch (error) {
      console.error("Error deleting custom field:", error);
      return { success: false, error };
    }
  },
};

export default CustomField;
