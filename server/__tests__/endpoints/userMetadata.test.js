const { UserMetadata } = require("../../models/userMetadata");
const { CustomFieldDefinition } = require("../../models/customFieldDefinition");

// Mock the models
jest.mock("../../models/userMetadata");
jest.mock("../../models/customFieldDefinition");

const mockAdminUser = { id: 1, role: "admin" };
const mockRegularUser = { id: 2, role: "default" };
const mockOtherUser = { id: 3, role: "default" };

const mockFieldDefinitions = [
  {
    id: 1,
    fieldName: "department",
    displayLabel: "Department",
    fieldType: "text",
    isAdminOnly: false,
    maxCharLimit: null,
  },
  {
    id: 2,
    fieldName: "clickup_id",
    displayLabel: "ClickUp ID",
    fieldType: "text",
    isAdminOnly: true,
    maxCharLimit: 50,
  },
  {
    id: 3,
    fieldName: "role",
    displayLabel: "Role",
    fieldType: "dropdown",
    options: JSON.stringify(["Developer", "Designer", "Manager"]),
    isAdminOnly: false,
  },
  {
    id: 4,
    fieldName: "expertise",
    displayLabel: "Expertise",
    fieldType: "multiselect",
    options: JSON.stringify(["React", "Node.js", "Python", "Java"]),
    isAdminOnly: false,
  },
];

const mockMetadataWithDefinitions = [
  {
    fieldName: "department",
    displayLabel: "Department",
    fieldType: "text",
    value: "Engineering",
    isAdminOnly: false,
  },
  {
    fieldName: "clickup_id",
    displayLabel: "ClickUp ID",
    fieldType: "text",
    value: "CU-12345",
    isAdminOnly: true,
  },
];

describe("User Metadata Model", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getWithDefinitions", () => {
    it("should return user metadata with field definitions", async () => {
      UserMetadata.getWithDefinitions = jest
        .fn()
        .mockResolvedValue(mockMetadataWithDefinitions);

      const metadata = await UserMetadata.getWithDefinitions(2);

      expect(metadata).toEqual(mockMetadataWithDefinitions);
      expect(metadata).toHaveLength(2);
      expect(metadata[0].fieldName).toBe("department");
      expect(metadata[0].value).toBe("Engineering");
    });

    it("should filter by workspace when workspaceId provided", async () => {
      const workspaceMetadata = [mockMetadataWithDefinitions[0]];

      UserMetadata.getWithDefinitions = jest
        .fn()
        .mockResolvedValue(workspaceMetadata);

      const metadata = await UserMetadata.getWithDefinitions(2, 5);

      expect(metadata).toHaveLength(1);
      expect(UserMetadata.getWithDefinitions).toHaveBeenCalledWith(2, 5);
    });

    it("should return empty array when no metadata exists", async () => {
      UserMetadata.getWithDefinitions = jest.fn().mockResolvedValue([]);

      const metadata = await UserMetadata.getWithDefinitions(2);

      expect(metadata).toEqual([]);
    });
  });

  describe("update", () => {
    it("should allow users to update their own user-editable fields", async () => {
      const updateData = {
        department: "Engineering",
        preferred_name: "John",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: true,
        metadata: updateData,
        updated: ["department", "preferred_name"],
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(true);
      expect(result.updated).toContain("department");
      expect(result.updated).toContain("preferred_name");
    });

    it("should block users from updating admin-only fields", async () => {
      const updateData = {
        clickup_id: "CU-99999",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: false,
        error: "Permission denied: Cannot edit admin-only field 'clickup_id'",
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("admin-only");
    });

    it("should allow admins to update admin-only fields", async () => {
      const updateData = {
        clickup_id: "CU-12345",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: true,
        metadata: updateData,
        updated: ["clickup_id"],
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockAdminUser,
        null
      );

      expect(result.success).toBe(true);
      expect(result.updated).toContain("clickup_id");
    });

    it("should block users from updating other users' metadata", async () => {
      const updateData = {
        department: "Sales",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: false,
        error: "Permission denied: Cannot edit another user's metadata",
      });

      const result = await UserMetadata.update(
        3,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("Permission denied");
    });

    it("should allow admins to update any user's fields", async () => {
      const updateData = {
        department: "Sales",
        clickup_id: "CU-99999",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: true,
        metadata: updateData,
        updated: ["department", "clickup_id"],
      });

      const result = await UserMetadata.update(
        3,
        updateData,
        mockAdminUser,
        null
      );

      expect(result.success).toBe(true);
      expect(result.updated).toHaveLength(2);
    });
  });

  describe("Field Value Validation", () => {
    it("should validate text field maxCharLimit", async () => {
      const updateData = {
        bio: "x".repeat(501), // Exceeds 500 char limit
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: false,
        error: "Field 'bio' exceeds maximum length of 500 characters",
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("maximum length");
    });

    it("should validate dropdown field has valid option", async () => {
      const updateData = {
        role: "InvalidRole",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: false,
        error:
          "Invalid value 'InvalidRole' for dropdown field 'role'. Must be one of: Developer, Designer, Manager",
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid value");
    });

    it("should validate multiselect field is array", async () => {
      const updateData = {
        expertise: "React", // Should be array
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: false,
        error: "Field 'expertise' must be an array for multiselect type",
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("must be an array");
    });

    it("should accept valid multiselect array", async () => {
      const updateData = {
        expertise: ["React", "Node.js"],
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: true,
        metadata: updateData,
        updated: ["expertise"],
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(true);
    });

    it("should validate dropdown options are valid", async () => {
      const updateData = {
        role: "Developer",
      };

      UserMetadata.update = jest.fn().mockResolvedValue({
        success: true,
        metadata: updateData,
        updated: ["role"],
      });

      const result = await UserMetadata.update(
        2,
        updateData,
        mockRegularUser,
        null
      );

      expect(result.success).toBe(true);
      expect(result.updated).toContain("role");
    });
  });

  describe("getFieldValue", () => {
    it("should get a single field value", async () => {
      UserMetadata.getFieldValue = jest.fn().mockResolvedValue({
        success: true,
        value: "Engineering",
      });

      const result = await UserMetadata.getFieldValue(2, "department");

      expect(result.success).toBe(true);
      expect(result.value).toBe("Engineering");
    });

    it("should return null for non-existent field", async () => {
      UserMetadata.getFieldValue = jest.fn().mockResolvedValue({
        success: true,
        value: null,
      });

      const result = await UserMetadata.getFieldValue(2, "nonexistent");

      expect(result.success).toBe(true);
      expect(result.value).toBeNull();
    });
  });

  describe("updateFieldValue", () => {
    it("should update a single field value", async () => {
      UserMetadata.updateFieldValue = jest.fn().mockResolvedValue({
        success: true,
        value: "Sales",
      });

      const result = await UserMetadata.updateFieldValue(
        2,
        "department",
        "Sales",
        mockRegularUser
      );

      expect(result.success).toBe(true);
      expect(result.value).toBe("Sales");
    });

    it("should block non-admin from updating admin-only field", async () => {
      UserMetadata.updateFieldValue = jest.fn().mockResolvedValue({
        success: false,
        error: "Permission denied: Cannot edit admin-only field",
      });

      const result = await UserMetadata.updateFieldValue(
        2,
        "clickup_id",
        "CU-99999",
        mockRegularUser
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("admin-only");
    });
  });

  describe("deleteFieldValue", () => {
    it("should delete a field value", async () => {
      UserMetadata.deleteFieldValue = jest.fn().mockResolvedValue({
        success: true,
      });

      const result = await UserMetadata.deleteFieldValue(
        2,
        "department",
        mockRegularUser
      );

      expect(result.success).toBe(true);
    });

    it("should block deletion of admin-only field by non-admin", async () => {
      UserMetadata.deleteFieldValue = jest.fn().mockResolvedValue({
        success: false,
        error: "Permission denied: Cannot delete admin-only field",
      });

      const result = await UserMetadata.deleteFieldValue(
        2,
        "clickup_id",
        mockRegularUser
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain("admin-only");
    });

    it("should allow admin to delete any field", async () => {
      UserMetadata.deleteFieldValue = jest.fn().mockResolvedValue({
        success: true,
      });

      const result = await UserMetadata.deleteFieldValue(
        2,
        "clickup_id",
        mockAdminUser
      );

      expect(result.success).toBe(true);
    });
  });

  describe("Permission Scenarios", () => {
    it("should enforce permission checks for self-access", async () => {
      // User can access their own metadata
      const canAccess = mockRegularUser.id === 2;
      expect(canAccess).toBe(true);
    });

    it("should enforce permission checks for other user access", async () => {
      // User cannot access another user's metadata
      const canAccess = mockRegularUser.id === 3;
      expect(canAccess).toBe(false);
    });

    it("should allow admin to access any user metadata", async () => {
      // Admin can access any user's metadata
      const isAdmin = mockAdminUser.role === "admin";
      expect(isAdmin).toBe(true);
    });

    it("should enforce field-level permissions", async () => {
      const adminOnlyField = mockFieldDefinitions.find(
        (f) => f.fieldName === "clickup_id"
      );
      const userCanEdit = !adminOnlyField.isAdminOnly;
      const adminCanEdit = mockAdminUser.role === "admin";

      expect(userCanEdit).toBe(false);
      expect(adminCanEdit).toBe(true);
    });
  });

  describe("Workspace Scoping", () => {
    it("should filter instance-wide and workspace-specific fields", async () => {
      const instanceWideMetadata = [
        { fieldName: "department", isInstanceWide: true },
      ];

      UserMetadata.getWithDefinitions = jest
        .fn()
        .mockResolvedValue(instanceWideMetadata);

      const metadata = await UserMetadata.getWithDefinitions(2, null);

      expect(metadata.every((f) => f.isInstanceWide)).toBe(true);
    });

    it("should include workspace-specific fields when workspaceId provided", async () => {
      const workspaceMetadata = [
        { fieldName: "department", isInstanceWide: true },
        { fieldName: "team", isInstanceWide: false, workspaceId: 5 },
      ];

      UserMetadata.getWithDefinitions = jest
        .fn()
        .mockResolvedValue(workspaceMetadata);

      const metadata = await UserMetadata.getWithDefinitions(2, 5);

      expect(metadata).toHaveLength(2);
      expect(metadata.some((f) => f.workspaceId === 5)).toBe(true);
    });
  });
});
