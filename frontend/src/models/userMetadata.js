import { API_BASE } from "@/utils/constants";
import { baseHeaders } from "@/utils/request";

/**
 * @typedef {Object} UserMetadataField
 * @property {number} id - The ID of the custom field definition
 * @property {string} fieldName - The normalized field name (snake_case)
 * @property {string} displayLabel - The human-readable field label
 * @property {string} fieldType - The field type (text, dropdown, multiselect)
 * @property {Array<string>|null} options - Available options for dropdown/multiselect
 * @property {string|null} defaultValue - Default value for the field
 * @property {number|null} maxCharLimit - Maximum character limit for text fields
 * @property {boolean} isAdminOnly - Whether only admins can edit this field
 * @property {boolean} isInstanceWide - Whether field is instance-wide or workspace-specific
 * @property {number|null} workspaceId - The workspace ID for workspace-specific fields
 * @property {any} value - The current value of the field for the user
 * @property {boolean} isDeprecated - Whether the value is deprecated (no longer in options)
 */

const UserMetadata = {
  /**
   * Get user's custom field metadata with field definitions
   * @param {number} userId - The user ID
   * @param {number|null} workspaceId - Optional workspace ID to filter fields
   * @returns {Promise<{metadata: UserMetadataField[], success: boolean}>}
   */
  getMetadata: async function (userId, workspaceId = null) {
    try {
      const params = workspaceId ? `?workspaceId=${workspaceId}` : "";
      return await fetch(`${API_BASE}/user/${userId}/metadata${params}`, {
        method: "GET",
        headers: baseHeaders(),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error fetching user metadata:", error);
          return { metadata: [], success: false };
        });
    } catch (error) {
      console.error("Error fetching user metadata:", error);
      return { metadata: [], success: false };
    }
  },

  /**
   * Update user's custom field metadata
   * @param {number} userId - The user ID
   * @param {Object} fieldUpdates - Object with fieldName: value pairs
   * @param {number|null} workspaceId - Optional workspace ID context
   * @returns {Promise<{success: boolean, metadata: Object|null, updated: Array<string>, error: string|null}>}
   */
  updateMetadata: async function (userId, fieldUpdates = {}, workspaceId = null) {
    try {
      const body = {
        ...fieldUpdates,
        ...(workspaceId && { workspaceId }),
      };

      return await fetch(`${API_BASE}/user/${userId}/metadata`, {
        method: "PUT",
        headers: baseHeaders(),
        body: JSON.stringify(body),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error updating user metadata:", error);
          return { success: false, metadata: null, updated: [], error };
        });
    } catch (error) {
      console.error("Error updating user metadata:", error);
      return { success: false, metadata: null, updated: [], error };
    }
  },

  /**
   * Get a single field value for a user
   * @param {number} userId - The user ID
   * @param {string} fieldName - The field name
   * @returns {Promise<{value: any|null, success: boolean}>}
   */
  getFieldValue: async function (userId, fieldName) {
    try {
      if (!fieldName) {
        return { value: null, success: false, error: "Field name is required" };
      }

      return await fetch(`${API_BASE}/user/${userId}/metadata/${fieldName}`, {
        method: "GET",
        headers: baseHeaders(),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error fetching field value:", error);
          return { value: null, success: false, error };
        });
    } catch (error) {
      console.error("Error fetching field value:", error);
      return { value: null, success: false, error };
    }
  },

  /**
   * Update a single field value for a user
   * @param {number} userId - The user ID
   * @param {string} fieldName - The field name
   * @param {any} value - The new value
   * @param {number|null} workspaceId - Optional workspace ID context
   * @returns {Promise<{success: boolean, value: any|null, error: string|null}>}
   */
  updateFieldValue: async function (userId, fieldName, value, workspaceId = null) {
    try {
      if (!fieldName) {
        return { success: false, value: null, error: "Field name is required" };
      }

      const body = {
        value,
        ...(workspaceId && { workspaceId }),
      };

      return await fetch(`${API_BASE}/user/${userId}/metadata/${fieldName}`, {
        method: "PUT",
        headers: baseHeaders(),
        body: JSON.stringify(body),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error updating field value:", error);
          return { success: false, value: null, error };
        });
    } catch (error) {
      console.error("Error updating field value:", error);
      return { success: false, value: null, error };
    }
  },

  /**
   * Delete a field value for a user (clear the field)
   * @param {number} userId - The user ID
   * @param {string} fieldName - The field name
   * @param {number|null} workspaceId - Optional workspace ID context
   * @returns {Promise<{success: boolean, error: string|null}>}
   */
  deleteFieldValue: async function (userId, fieldName, workspaceId = null) {
    try {
      if (!fieldName) {
        return { success: false, error: "Field name is required" };
      }

      const params = workspaceId ? `?workspaceId=${workspaceId}` : "";

      return await fetch(`${API_BASE}/user/${userId}/metadata/${fieldName}${params}`, {
        method: "DELETE",
        headers: baseHeaders(),
      })
        .then((res) => res.json())
        .catch((error) => {
          console.error("Error deleting field value:", error);
          return { success: false, error };
        });
    } catch (error) {
      console.error("Error deleting field value:", error);
      return { success: false, error };
    }
  },
};

export default UserMetadata;
