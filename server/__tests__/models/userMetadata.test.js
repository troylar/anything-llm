const { UserMetadata } = require("../../models/userMetadata");
const { CustomFieldDefinition } = require("../../models/customFieldDefinition");
const prisma = require("../../utils/prisma");

jest.mock("../../utils/prisma", () => ({
  users: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
}));

jest.mock("../../models/customFieldDefinition");

const mockUser = {
  id: 1,
  metadata: '{"department":"Engineering","role":"Developer"}',
};

const mockFieldDefs = [
  {
    id: 1,
    fieldName: "department",
    fieldType: "dropdown",
    options: '["Engineering","Sales"]',
    isAdminOnly: false,
  },
  {
    id: 2,
    fieldName: "clickup_id",
    fieldType: "text",
    maxCharLimit: 50,
    isAdminOnly: true,
  },
];

describe("UserMetadata", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("get", () => {
    it("should parse and return metadata", async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);

      const metadata = await UserMetadata.get(1);

      expect(metadata).toEqual({
        department: "Engineering",
        role: "Developer",
      });
    });

    it("should return empty object for null metadata", async () => {
      prisma.users.findUnique.mockResolvedValue({ id: 1, metadata: null });

      const metadata = await UserMetadata.get(1);

      expect(metadata).toEqual({});
    });
  });

  describe("update", () => {
    it("should allow admin to update admin-only field", async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);
      CustomFieldDefinition.where.mockResolvedValue(mockFieldDefs);
      prisma.users.update.mockResolvedValue({});

      const result = await UserMetadata.update(
        1,
        { clickup_id: "CU-12345" },
        { id: 2, role: "admin" }
      );

      expect(result.error).toBeNull();
      expect(result.updated).toContain("clickup_id");
    });

    it("should block non-admin from updating admin-only field", async () => {
      CustomFieldDefinition.where.mockResolvedValue(mockFieldDefs);

      const result = await UserMetadata.update(
        1,
        { clickup_id: "CU-12345" },
        { id: 1, role: "default" }
      );

      expect(result.error).toContain("admin-only");
    });

    it("should allow user to update their own user-editable field", async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);
      CustomFieldDefinition.where.mockResolvedValue(mockFieldDefs);
      prisma.users.update.mockResolvedValue({});

      const result = await UserMetadata.update(
        1,
        { department: "Sales" },
        { id: 1, role: "default" }
      );

      expect(result.error).toBeNull();
      expect(result.updated).toContain("department");
    });
  });

  describe("validateFieldValue", () => {
    it("should validate text field with max length", () => {
      const fieldDef = {
        fieldType: "text",
        maxCharLimit: 10,
      };

      expect(() =>
        UserMetadata.validateFieldValue(fieldDef, "This is too long")
      ).toThrow("exceeds maximum length");
    });

    it("should validate multiselect as array", () => {
      const fieldDef = {
        fieldType: "multiselect",
        options: '["React","Vue","Angular"]',
      };

      const result = UserMetadata.validateFieldValue(fieldDef, [
        "React",
        "Vue",
      ]);
      expect(result).toEqual(["React", "Vue"]);
    });

    it("should reject non-array for multiselect", () => {
      const fieldDef = {
        fieldType: "multiselect",
      };

      expect(() =>
        UserMetadata.validateFieldValue(fieldDef, "Not an array")
      ).toThrow("must be an array");
    });
  });
});
