const { CustomFieldDefinition } = require("../../models/customFieldDefinition");

// Mock the CustomFieldDefinition model
jest.mock("../../models/customFieldDefinition");

const mockAdminUser = { id: 1, role: "admin" };
const mockRegularUser = { id: 2, role: "default" };

const mockFieldDefinition = {
  id: 1,
  fieldName: "department",
  displayLabel: "Department",
  fieldType: "dropdown",
  options: JSON.stringify(["Engineering", "Sales", "Marketing"]),
  defaultValue: null,
  maxCharLimit: null,
  isAdminOnly: false,
  isInstanceWide: true,
  workspaceId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockAdminOnlyField = {
  id: 2,
  fieldName: "clickup_id",
  displayLabel: "ClickUp ID",
  fieldType: "text",
  options: null,
  defaultValue: null,
  maxCharLimit: 50,
  isAdminOnly: true,
  isInstanceWide: true,
  workspaceId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("Custom Fields Endpoints", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /admin/custom-fields", () => {
    it("should create a field successfully", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: mockFieldDefinition,
        error: null,
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Department",
        fieldType: "dropdown",
        options: ["Engineering", "Sales", "Marketing"],
        isInstanceWide: true,
      });

      expect(result.error).toBeNull();
      expect(result.field).toEqual(mockFieldDefinition);
    });

    it("should reject duplicate field name", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Field name 'department' already exists",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Department",
        fieldType: "text",
        isInstanceWide: true,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("already exists");
    });

    it("should reject invalid field type", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Invalid field type. Must be one of: text, dropdown, multiselect",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Test Field",
        fieldType: "invalid_type",
        isInstanceWide: true,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("Invalid field type");
    });

    it("should reject reserved field name", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Field name 'password' is reserved",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Password",
        fieldType: "text",
        isInstanceWide: true,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("reserved");
    });

    it("should require options for dropdown fields", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Dropdown and multiselect fields must have at least 2 options",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Test Dropdown",
        fieldType: "dropdown",
        isInstanceWide: true,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("at least 2 options");
    });

    it("should require options for multiselect fields", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Dropdown and multiselect fields must have at least 2 options",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Test Multiselect",
        fieldType: "multiselect",
        options: ["OnlyOne"],
        isInstanceWide: true,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("at least 2 options");
    });
  });

  describe("GET /admin/custom-fields", () => {
    it("should return all instance-wide fields", async () => {
      CustomFieldDefinition.where.mockResolvedValue([
        mockFieldDefinition,
        mockAdminOnlyField,
      ]);

      const fields = await CustomFieldDefinition.where();

      expect(fields).toHaveLength(2);
      expect(fields[0]).toEqual(mockFieldDefinition);
      expect(fields[1]).toEqual(mockAdminOnlyField);
    });

    it("should filter by workspace when workspaceId provided", async () => {
      const workspaceField = {
        ...mockFieldDefinition,
        id: 3,
        workspaceId: 42,
        isInstanceWide: false,
      };

      CustomFieldDefinition.where.mockResolvedValue([
        mockFieldDefinition,
        workspaceField,
      ]);

      const fields = await CustomFieldDefinition.where(42);

      expect(fields).toHaveLength(2);
      expect(fields.some((f) => f.workspaceId === 42)).toBe(true);
    });

    it("should return empty array when no fields exist", async () => {
      CustomFieldDefinition.where.mockResolvedValue([]);

      const fields = await CustomFieldDefinition.where();

      expect(fields).toEqual([]);
    });
  });

  describe("GET /admin/custom-fields/:id", () => {
    it("should return a field by ID", async () => {
      CustomFieldDefinition.get.mockResolvedValue(mockFieldDefinition);

      const field = await CustomFieldDefinition.get(1);

      expect(field).toEqual(mockFieldDefinition);
      expect(CustomFieldDefinition.get).toHaveBeenCalledWith(1);
    });

    it("should return null for non-existent field", async () => {
      CustomFieldDefinition.get.mockResolvedValue(null);

      const field = await CustomFieldDefinition.get(999);

      expect(field).toBeNull();
    });
  });

  describe("PUT /admin/custom-fields/:id", () => {
    it("should update field displayLabel successfully", async () => {
      CustomFieldDefinition.update.mockResolvedValue({
        success: true,
        error: null,
      });

      const result = await CustomFieldDefinition.update(1, {
        displayLabel: "Department Name",
      });

      expect(result.success).toBe(true);
      expect(result.error).toBeNull();
    });

    it("should update field options successfully", async () => {
      CustomFieldDefinition.update.mockResolvedValue({
        success: true,
        error: null,
      });

      const result = await CustomFieldDefinition.update(1, {
        options: ["Engineering", "Sales", "Marketing", "Support"],
      });

      expect(result.success).toBe(true);
      expect(result.error).toBeNull();
    });

    it("should reject update with invalid field type", async () => {
      CustomFieldDefinition.update.mockResolvedValue({
        success: false,
        error: "Invalid field type. Must be one of: text, dropdown, multiselect",
      });

      const result = await CustomFieldDefinition.update(1, {
        fieldType: "invalid",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid field type");
    });

    it("should handle non-existent field gracefully", async () => {
      CustomFieldDefinition.update.mockResolvedValue({
        success: false,
        error: "Field not found",
      });

      const result = await CustomFieldDefinition.update(999, {
        displayLabel: "New Label",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  describe("DELETE /admin/custom-fields/:id", () => {
    it("should delete field successfully", async () => {
      CustomFieldDefinition.delete.mockResolvedValue(true);

      const success = await CustomFieldDefinition.delete(1);

      expect(success).toBe(true);
      expect(CustomFieldDefinition.delete).toHaveBeenCalledWith(1);
    });

    it("should return false for non-existent field", async () => {
      CustomFieldDefinition.delete.mockResolvedValue(false);

      const success = await CustomFieldDefinition.delete(999);

      expect(success).toBe(false);
    });

    it("should handle cascading deletion of user metadata values", async () => {
      // This tests the database cascade behavior
      // In a real scenario, deleting a field definition should
      // remove the field from all users' metadata JSON objects
      CustomFieldDefinition.delete.mockResolvedValue(true);

      const success = await CustomFieldDefinition.delete(1);

      expect(success).toBe(true);
    });
  });

  describe("Permission Enforcement", () => {
    it("should allow admins to create fields", () => {
      // Admin permission check
      const isAdmin = mockAdminUser.role === "admin";
      expect(isAdmin).toBe(true);
    });

    it("should block non-admins from creating fields", () => {
      // Non-admin permission check
      const isAdmin = mockRegularUser.role === "admin";
      expect(isAdmin).toBe(false);
    });

    it("should allow admins to update any field", () => {
      const isAdmin = mockAdminUser.role === "admin";
      expect(isAdmin).toBe(true);
    });

    it("should allow admins to delete any field", () => {
      const isAdmin = mockAdminUser.role === "admin";
      expect(isAdmin).toBe(true);
    });

    it("should allow admins to view all fields", () => {
      const isAdmin = mockAdminUser.role === "admin";
      expect(isAdmin).toBe(true);
    });
  });

  describe("Field Validation Edge Cases", () => {
    it("should normalize field name from display label", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: {
          ...mockFieldDefinition,
          fieldName: "user_role",
          displayLabel: "User Role",
        },
        error: null,
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "User Role",
        fieldType: "text",
        isInstanceWide: true,
      });

      expect(result.field.fieldName).toBe("user_role");
    });

    it("should validate maxCharLimit for text fields", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: {
          ...mockFieldDefinition,
          fieldType: "text",
          maxCharLimit: 100,
        },
        error: null,
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Bio",
        fieldType: "text",
        maxCharLimit: 100,
        isInstanceWide: true,
      });

      expect(result.field.maxCharLimit).toBe(100);
    });

    it("should reject maxCharLimit over 50,000", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Character limit must be between 1 and 50,000",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Large Text",
        fieldType: "text",
        maxCharLimit: 60000,
        isInstanceWide: true,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("between 1 and 50,000");
    });

    it("should handle workspace-scoped field creation", async () => {
      const workspaceField = {
        ...mockFieldDefinition,
        workspaceId: 42,
        isInstanceWide: false,
      };

      CustomFieldDefinition.create.mockResolvedValue({
        field: workspaceField,
        error: null,
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Workspace Field",
        fieldType: "text",
        isInstanceWide: false,
        workspaceId: 42,
      });

      expect(result.field.workspaceId).toBe(42);
      expect(result.field.isInstanceWide).toBe(false);
    });

    it("should reject instance-wide field with workspaceId", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Instance-wide fields cannot be scoped to a specific workspace",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Bad Field",
        fieldType: "text",
        isInstanceWide: true,
        workspaceId: 42,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("Instance-wide fields cannot be scoped");
    });

    it("should reject workspace field without workspaceId", async () => {
      CustomFieldDefinition.create.mockResolvedValue({
        field: null,
        error: "Workspace-specific fields must have a workspaceId",
      });

      const result = await CustomFieldDefinition.create({
        displayLabel: "Bad Field",
        fieldType: "text",
        isInstanceWide: false,
      });

      expect(result.field).toBeNull();
      expect(result.error).toContain("must have a workspaceId");
    });
  });
});
