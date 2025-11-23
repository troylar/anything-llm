const { CustomFieldDefinition } = require("../../models/customFieldDefinition");
const prisma = require("../../utils/prisma");

// Mock Prisma
jest.mock("../../utils/prisma", () => ({
  user_custom_field_definitions: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockFieldDefinition = {
  id: 1,
  fieldName: "department",
  displayLabel: "Department",
  fieldType: "dropdown",
  options: '["Engineering","Sales","Marketing"]',
  defaultValue: null,
  maxCharLimit: null,
  isAdminOnly: false,
  isInstanceWide: true,
  workspaceId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("CustomFieldDefinition", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("normalizeFieldName", () => {
    it("should normalize display label to field name", () => {
      expect(CustomFieldDefinition.normalizeFieldName("User Role")).toBe(
        "user_role"
      );
      expect(CustomFieldDefinition.normalizeFieldName("ClickUp ID")).toBe(
        "clickup_id"
      );
      expect(CustomFieldDefinition.normalizeFieldName("Department Name")).toBe(
        "department_name"
      );
    });

    it("should handle special characters", () => {
      expect(
        CustomFieldDefinition.normalizeFieldName("User's @Preference!")
      ).toBe("user_s_preference");
    });

    it("should remove leading/trailing underscores", () => {
      expect(CustomFieldDefinition.normalizeFieldName("  _Field_  ")).toBe(
        "field"
      );
    });
  });

  describe("validateFieldName", () => {
    it("should accept valid field names", () => {
      expect(CustomFieldDefinition.validateFieldName("department")).toBe(true);
      expect(CustomFieldDefinition.validateFieldName("user_role")).toBe(true);
      expect(CustomFieldDefinition.validateFieldName("clickup_id123")).toBe(
        true
      );
    });

    it("should reject reserved field names", () => {
      expect(() =>
        CustomFieldDefinition.validateFieldName("name")
      ).toThrow("reserved");
      expect(() =>
        CustomFieldDefinition.validateFieldName("password")
      ).toThrow("reserved");
      expect(() =>
        CustomFieldDefinition.validateFieldName("metadata")
      ).toThrow("reserved");
    });

    it("should reject invalid characters", () => {
      expect(() =>
        CustomFieldDefinition.validateFieldName("User-Role")
      ).toThrow("lowercase letters, numbers, and underscores");
      expect(() =>
        CustomFieldDefinition.validateFieldName("user role")
      ).toThrow("lowercase letters, numbers, and underscores");
    });
  });

  describe("create", () => {
    it("should create a field with normalized name", async () => {
      prisma.user_custom_field_definitions.create.mockResolvedValue(
        mockFieldDefinition
      );

      const { field, error } = await CustomFieldDefinition.create({
        displayLabel: "Department",
        fieldType: "dropdown",
        options: ["Engineering", "Sales", "Marketing"],
        isInstanceWide: true,
      });

      expect(error).toBeNull();
      expect(field).toEqual(mockFieldDefinition);
      expect(
        prisma.user_custom_field_definitions.create
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            fieldName: "department",
            displayLabel: "Department",
            fieldType: "dropdown",
          }),
        })
      );
    });

    it("should reject invalid field type", async () => {
      const { field, error } = await CustomFieldDefinition.create({
        displayLabel: "Test Field",
        fieldType: "invalid_type",
      });

      expect(field).toBeNull();
      expect(error).toContain("Invalid field type");
    });

    it("should reject dropdown without options", async () => {
      const { field, error} = await CustomFieldDefinition.create({
        displayLabel: "Test Field",
        fieldType: "dropdown",
      });

      expect(field).toBeNull();
      expect(error).toContain("at least 2 options");
    });

    it("should reject reserved field names", async () => {
      const { field, error } = await CustomFieldDefinition.create({
        displayLabel: "Name", // will normalize to "name" which is reserved
        fieldType: "text",
      });

      expect(field).toBeNull();
      expect(error).toContain("reserved");
    });

    it("should reject instance-wide field with workspaceId", async () => {
      const { field, error } = await CustomFieldDefinition.create({
        displayLabel: "Test Field",
        fieldType: "text",
        isInstanceWide: true,
        workspaceId: 123,
      });

      expect(field).toBeNull();
      expect(error).toContain("Instance-wide fields cannot be scoped");
    });

    it("should reject workspace-specific field without workspaceId", async () => {
      const { field, error } = await CustomFieldDefinition.create({
        displayLabel: "Test Field",
        fieldType: "text",
        isInstanceWide: false,
      });

      expect(field).toBeNull();
      expect(error).toContain("must have a workspaceId");
    });
  });

  describe("get", () => {
    it("should retrieve field by ID", async () => {
      prisma.user_custom_field_definitions.findUnique.mockResolvedValue(
        mockFieldDefinition
      );

      const field = await CustomFieldDefinition.get(1);

      expect(field).toEqual(mockFieldDefinition);
      expect(
        prisma.user_custom_field_definitions.findUnique
      ).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it("should return null for non-existent field", async () => {
      prisma.user_custom_field_definitions.findUnique.mockResolvedValue(null);

      const field = await CustomFieldDefinition.get(999);

      expect(field).toBeNull();
    });
  });

  describe("where", () => {
    it("should retrieve instance-wide fields when no workspaceId provided", async () => {
      prisma.user_custom_field_definitions.findMany.mockResolvedValue([
        mockFieldDefinition,
      ]);

      const fields = await CustomFieldDefinition.where();

      expect(fields).toHaveLength(1);
      expect(
        prisma.user_custom_field_definitions.findMany
      ).toHaveBeenCalledWith({
        where: { isInstanceWide: true },
        orderBy: { createdAt: "asc" },
      });
    });

    it("should retrieve instance-wide + workspace-specific fields when workspaceId provided", async () => {
      prisma.user_custom_field_definitions.findMany.mockResolvedValue([
        mockFieldDefinition,
      ]);

      const fields = await CustomFieldDefinition.where(42);

      expect(fields).toHaveLength(1);
      expect(
        prisma.user_custom_field_definitions.findMany
      ).toHaveBeenCalledWith({
        where: { OR: [{ isInstanceWide: true }, { workspaceId: 42 }] },
        orderBy: { createdAt: "asc" },
      });
    });
  });

  describe("update", () => {
    it("should update field successfully", async () => {
      prisma.user_custom_field_definitions.findUnique.mockResolvedValue(
        mockFieldDefinition
      );
      prisma.user_custom_field_definitions.update.mockResolvedValue({
        ...mockFieldDefinition,
        displayLabel: "Department Name",
      });

      const { success, error } = await CustomFieldDefinition.update(1, {
        displayLabel: "Department Name",
      });

      expect(success).toBe(true);
      expect(error).toBeNull();
    });

    it("should reject update with invalid field type", async () => {
      prisma.user_custom_field_definitions.findUnique.mockResolvedValue(
        mockFieldDefinition
      );

      const { success, error } = await CustomFieldDefinition.update(1, {
        fieldType: "invalid",
      });

      expect(success).toBe(false);
      expect(error).toContain("Invalid field type");
    });
  });

  describe("delete", () => {
    it("should delete field successfully", async () => {
      prisma.user_custom_field_definitions.delete.mockResolvedValue(
        mockFieldDefinition
      );

      const result = await CustomFieldDefinition.delete(1);

      expect(result).toBe(true);
      expect(
        prisma.user_custom_field_definitions.delete
      ).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it("should return false for non-existent field", async () => {
      prisma.user_custom_field_definitions.delete.mockRejectedValue(
        new Error("Not found")
      );

      const result = await CustomFieldDefinition.delete(999);

      expect(result).toBe(false);
    });
  });
});
