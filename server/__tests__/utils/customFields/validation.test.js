const {
  normalizeFieldName,
  validateFieldName,
  validateFieldType,
  validateFieldOptions,
  validateMaxCharLimit,
  sanitizeForPrompt,
} = require("../../../utils/customFields/validation");

describe("Custom Fields Validation", () => {
  describe("normalizeFieldName", () => {
    it("should normalize standard labels", () => {
      expect(normalizeFieldName("User Role")).toBe("user_role");
      expect(normalizeFieldName("ClickUp ID")).toBe("clickup_id");
    });

    it("should handle special characters", () => {
      expect(normalizeFieldName("User's @Email!")).toBe("user_s_email");
    });

    it("should remove leading/trailing underscores", () => {
      expect(normalizeFieldName("  Field  ")).toBe("field");
    });
  });

  describe("validateFieldName", () => {
    it("should accept valid names", () => {
      expect(validateFieldName("department")).toBe(true);
      expect(validateFieldName("user_role_123")).toBe(true);
    });

    it("should reject reserved names", () => {
      expect(() => validateFieldName("name")).toThrow("reserved");
      expect(() => validateFieldName("password")).toThrow("reserved");
    });

    it("should reject invalid characters", () => {
      expect(() => validateFieldName("User-Role")).toThrow(
        "lowercase letters"
      );
    });
  });

  describe("validateFieldType", () => {
    it("should accept valid types", () => {
      expect(validateFieldType("text")).toBe(true);
      expect(validateFieldType("dropdown")).toBe(true);
      expect(validateFieldType("multiselect")).toBe(true);
    });

    it("should reject invalid types", () => {
      expect(() => validateFieldType("invalid")).toThrow("Invalid field type");
    });
  });

  describe("validateFieldOptions", () => {
    it("should require options for dropdown", () => {
      expect(() => validateFieldOptions("dropdown", null)).toThrow(
        "must have an options array"
      );
    });

    it("should require at least 2 options", () => {
      expect(() => validateFieldOptions("dropdown", ["One"])).toThrow(
        "at least 2 options"
      );
    });

    it("should accept valid options", () => {
      expect(
        validateFieldOptions("dropdown", ["Option1", "Option2"])
      ).toBe(true);
    });
  });

  describe("validateMaxCharLimit", () => {
    it("should accept valid limits", () => {
      expect(validateMaxCharLimit(100)).toBe(true);
      expect(validateMaxCharLimit(null)).toBe(true);
    });

    it("should reject invalid limits", () => {
      expect(() => validateMaxCharLimit(0)).toThrow("between 1 and 50,000");
      expect(() => validateMaxCharLimit(60000)).toThrow(
        "between 1 and 50,000"
      );
    });
  });

  describe("sanitizeForPrompt", () => {
    it("should convert arrays to comma-separated strings", () => {
      expect(sanitizeForPrompt(["React", "Vue", "Angular"])).toBe(
        "React, Vue, Angular"
      );
    });

    it("should remove curly braces", () => {
      expect(sanitizeForPrompt("{inject}")).toBe("inject");
    });

    it("should handle null values", () => {
      expect(sanitizeForPrompt(null)).toBe("");
    });
  });
});
