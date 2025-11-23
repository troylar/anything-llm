const { reqBody } = require("../utils/http");
const {
  strictMultiUserRoleValid,
  ROLES,
} = require("../utils/middleware/multiUserProtected");
const { validatedRequest } = require("../utils/middleware/validatedRequest");
const { CustomFieldDefinition } = require("../models/customFieldDefinition");

function customFieldEndpoints(app) {
  if (!app) return;

  /**
   * GET /admin/custom-fields
   * List all custom field definitions
   * Admin-only endpoint
   */
  app.get(
    "/admin/custom-fields",
    [validatedRequest, strictMultiUserRoleValid([ROLES.admin])],
    async (request, response) => {
      try {
        const { workspaceId } = request.query;
        const fields = await CustomFieldDefinition.where(
          workspaceId ? Number(workspaceId) : null
        );
        response.status(200).json({ success: true, fields });
      } catch (error) {
        console.error("Error listing custom fields:", error);
        response.status(500).json({
          success: false,
          error: `Failed to list custom fields: ${error.message}`,
        });
      }
    }
  );

  /**
   * GET /admin/custom-fields/:id
   * Get a single custom field definition by ID
   * Admin-only endpoint
   */
  app.get(
    "/admin/custom-fields/:id",
    [validatedRequest, strictMultiUserRoleValid([ROLES.admin])],
    async (request, response) => {
      try {
        const { id } = request.params;
        const field = await CustomFieldDefinition.get(Number(id));

        if (!field) {
          return response.status(404).json({
            success: false,
            error: "Custom field not found",
          });
        }

        response.status(200).json({ success: true, field });
      } catch (error) {
        console.error("Error fetching custom field:", error);
        response.status(500).json({
          success: false,
          error: `Failed to fetch custom field: ${error.message}`,
        });
      }
    }
  );

  /**
   * POST /admin/custom-fields
   * Create a new custom field definition
   * Admin-only endpoint
   */
  app.post(
    "/admin/custom-fields",
    [validatedRequest, strictMultiUserRoleValid([ROLES.admin])],
    async (request, response) => {
      try {
        const data = reqBody(request);

        // Validation
        if (!data.displayLabel || !data.fieldType) {
          return response.status(400).json({
            success: false,
            error: "Display label and field type are required",
          });
        }

        // Create field
        const { field, error } = await CustomFieldDefinition.create(data);

        if (error) {
          return response.status(400).json({
            success: false,
            error,
          });
        }

        response.status(200).json({
          success: true,
          field,
        });
      } catch (error) {
        console.error("Error creating custom field:", error);
        response.status(500).json({
          success: false,
          error: `Failed to create custom field: ${error.message}`,
        });
      }
    }
  );

  /**
   * PUT /admin/custom-fields/:id
   * Update an existing custom field definition
   * Admin-only endpoint
   */
  app.put(
    "/admin/custom-fields/:id",
    [validatedRequest, strictMultiUserRoleValid([ROLES.admin])],
    async (request, response) => {
      try {
        const { id } = request.params;
        const updates = reqBody(request);

        const { success, error } = await CustomFieldDefinition.update(
          Number(id),
          updates
        );

        if (!success) {
          return response.status(400).json({
            success: false,
            error,
          });
        }

        response.status(200).json({ success: true });
      } catch (error) {
        console.error("Error updating custom field:", error);
        response.status(500).json({
          success: false,
          error: `Failed to update custom field: ${error.message}`,
        });
      }
    }
  );

  /**
   * DELETE /admin/custom-fields/:id
   * Delete a custom field definition
   * Admin-only endpoint
   */
  app.delete(
    "/admin/custom-fields/:id",
    [validatedRequest, strictMultiUserRoleValid([ROLES.admin])],
    async (request, response) => {
      try {
        const { id } = request.params;
        const success = await CustomFieldDefinition.delete(Number(id));

        if (!success) {
          return response.status(404).json({
            success: false,
            error: "Custom field not found",
          });
        }

        response.status(200).json({
          success: true,
          message: "Field deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting custom field:", error);
        response.status(500).json({
          success: false,
          error: `Failed to delete custom field: ${error.message}`,
        });
      }
    }
  );
}

module.exports = { customFieldEndpoints };
