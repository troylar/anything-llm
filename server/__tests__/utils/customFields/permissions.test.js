const {
  canEditField,
  filterEditableFields,
  canManageFieldDefinitions,
  canAccessUserMetadata,
} = require("../../../utils/customFields/permissions");

const adminUser = { id: 1, role: "admin" };
const regularUser = { id: 2, role: "default" };

const adminOnlyField = {
  fieldName: "clickup_id",
  isAdminOnly: true,
};

const userEditableField = {
  fieldName: "department",
  isAdminOnly: false,
};

describe("Custom Fields Permissions", () => {
  describe("canEditField", () => {
    it("should allow admin to edit admin-only fields", () => {
      expect(canEditField(adminOnlyField, adminUser, 2)).toBe(true);
    });

    it("should block non-admin from editing admin-only fields", () => {
      expect(canEditField(adminOnlyField, regularUser, 2)).toBe(false);
    });

    it("should allow user to edit their own user-editable fields", () => {
      expect(canEditField(userEditableField, regularUser, 2)).toBe(true);
    });

    it("should block user from editing other users' fields", () => {
      expect(canEditField(userEditableField, regularUser, 99)).toBe(false);
    });

    it("should allow admin to edit any user's user-editable fields", () => {
      expect(canEditField(userEditableField, adminUser, 99)).toBe(true);
    });
  });

  describe("filterEditableFields", () => {
    const fieldDefs = [adminOnlyField, userEditableField];

    it("should allow admin to edit all fields", () => {
      const updates = { clickup_id: "CU-123", department: "Sales" };
      const { allowed, denied } = filterEditableFields(
        updates,
        fieldDefs,
        adminUser,
        2
      );

      expect(allowed).toEqual(updates);
      expect(denied).toHaveLength(0);
    });

    it("should filter out admin-only fields for regular users", () => {
      const updates = { clickup_id: "CU-123", department: "Sales" };
      const { allowed, denied } = filterEditableFields(
        updates,
        fieldDefs,
        regularUser,
        2
      );

      expect(allowed).toEqual({ department: "Sales" });
      expect(denied).toContain("clickup_id");
    });
  });

  describe("canManageFieldDefinitions", () => {
    it("should allow admins to manage field definitions", () => {
      expect(canManageFieldDefinitions(adminUser)).toBe(true);
    });

    it("should block non-admins from managing field definitions", () => {
      expect(canManageFieldDefinitions(regularUser)).toBe(false);
    });
  });

  describe("canAccessUserMetadata", () => {
    it("should allow admin to access any user's metadata", () => {
      expect(canAccessUserMetadata(adminUser, 99)).toBe(true);
    });

    it("should allow user to access their own metadata", () => {
      expect(canAccessUserMetadata(regularUser, 2)).toBe(true);
    });

    it("should block user from accessing other users' metadata", () => {
      expect(canAccessUserMetadata(regularUser, 99)).toBe(false);
    });
  });
});
