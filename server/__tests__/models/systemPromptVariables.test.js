const { SystemPromptVariables } = require("../../models/systemPromptVariables");
const prisma = require("../../utils/prisma");

const mockUser = {
  id: 1,
  username: "john.doe",
  bio: "I am a test user",
  metadata: JSON.stringify({
    department: "Engineering",
    role: "Developer",
    expertise: ["React", "Node.js"],
    clickup_id: "CU-12345",
  }),
};

const mockWorkspace = {
  id: 1,
  name: "Test Workspace",
  slug: 'test-workspace',
};

const mockSystemPromptVariables = [
  {
    id: 1,
    key: "mystaticvariable",
    value: "AnythingLLM testing runtime",
    description: "A test variable",
    type: "static",
    userId: null,
  },
];

const mockCustomFieldDefinitions = [
  {
    fieldName: "department",
    displayLabel: "Department",
    fieldType: "text",
    isAdminOnly: false,
  },
  {
    fieldName: "role",
    displayLabel: "Role",
    fieldType: "dropdown",
    isAdminOnly: false,
  },
  {
    fieldName: "expertise",
    displayLabel: "Expertise",
    fieldType: "multiselect",
    isAdminOnly: false,
  },
  {
    fieldName: "clickup_id",
    displayLabel: "ClickUp ID",
    fieldType: "text",
    isAdminOnly: true,
  },
];

describe("SystemPromptVariables.expandSystemPromptVariables", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock just the Prisma actions since that is what is used by default values
    prisma.system_prompt_variables.findMany = jest.fn().mockResolvedValue(mockSystemPromptVariables);
    prisma.workspaces.findUnique = jest.fn().mockResolvedValue(mockWorkspace);
    prisma.users.findUnique = jest.fn().mockResolvedValue(mockUser);
    prisma.user_custom_field_definitions.findMany = jest.fn().mockResolvedValue(mockCustomFieldDefinitions);
  });

  it("should expand user-defined system prompt variables", async () => {
    const variables = await SystemPromptVariables.expandSystemPromptVariables("Hello {mystaticvariable}");
    expect(variables).toBe(`Hello ${mockSystemPromptVariables[0].value}`);
  });

  it("should expand workspace-defined system prompt variables", async () => {
    const variables = await SystemPromptVariables.expandSystemPromptVariables("Hello {workspace.name}", null, mockWorkspace.id);
    expect(variables).toBe(`Hello ${mockWorkspace.name}`);
  });

  it("should expand user-defined system prompt variables", async () => {
    const variables = await SystemPromptVariables.expandSystemPromptVariables("Hello {user.name}", mockUser.id);
    expect(variables).toBe(`Hello ${mockUser.username}`);
  });

  it("should work with any combination of variables", async () => {
    const variables = await SystemPromptVariables.expandSystemPromptVariables("Hello {mystaticvariable} {workspace.name} {user.name}", mockUser.id, mockWorkspace.id);
    expect(variables).toBe(`Hello ${mockSystemPromptVariables[0].value} ${mockWorkspace.name} ${mockUser.username}`);
  });

  it('should fail gracefully with invalid variables that are undefined for any reason', async () => {
    // Undefined sub-fields on valid classes are push to a placeholder [Class prop]. This is expected behavior.
    const variables = await SystemPromptVariables.expandSystemPromptVariables("Hello {invalid.variable} {user.password} the current user is {user.name} on workspace id #{workspace.id}", null, null);
    expect(variables).toBe("Hello {invalid.variable} [User password] the current user is [User name] on workspace id #[Workspace ID]");
  });

  it("should expand custom field text variables", async () => {
    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "User is in {user.department} department",
      mockUser.id
    );
    expect(result).toBe("User is in Engineering department");
  });

  it("should expand custom field dropdown variables", async () => {
    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "User role is {user.role}",
      mockUser.id
    );
    expect(result).toBe("User role is Developer");
  });

  it("should expand custom field multiselect variables as comma-separated list", async () => {
    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "User has expertise in {user.expertise}",
      mockUser.id
    );
    expect(result).toBe("User has expertise in React, Node.js");
  });

  it("should expand admin-only custom field variables", async () => {
    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "ClickUp ID: {user.clickup_id}",
      mockUser.id
    );
    expect(result).toBe("ClickUp ID: CU-12345");
  });

  it("should return empty string for missing custom field values", async () => {
    prisma.users.findUnique = jest.fn().mockResolvedValue({
      ...mockUser,
      metadata: JSON.stringify({}), // No field values
    });

    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "Department: {user.department}",
      mockUser.id
    );
    expect(result).toBe("Department: ");
  });

  it("should handle deleted custom fields gracefully", async () => {
    prisma.user_custom_field_definitions.findMany = jest.fn().mockResolvedValue([]);

    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "Department: {user.department}",
      mockUser.id
    );
    // Since field definition doesn't exist, it's treated as undefined and shows placeholder
    expect(result).toBe("Department: [User department]");
  });

  it("should work with combination of regular and custom field variables", async () => {
    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "Hello {user.name} from {user.department} in workspace {workspace.name}",
      mockUser.id,
      mockWorkspace.id
    );
    expect(result).toBe("Hello john.doe from Engineering in workspace Test Workspace");
  });

  it("should sanitize custom field values to prevent prompt injection", async () => {
    prisma.users.findUnique = jest.fn().mockResolvedValue({
      ...mockUser,
      metadata: JSON.stringify({
        department: "Engineering{malicious}",
      }),
    });

    const result = await SystemPromptVariables.expandSystemPromptVariables(
      "Department: {user.department}",
      mockUser.id
    );
    // Curly braces should be removed by sanitizeForPrompt
    expect(result).toBe("Department: Engineeringmalicious");
  });
});