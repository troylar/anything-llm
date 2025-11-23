/**
 * Custom field permission utilities
 */

/**
 * Checks if a user can edit a specific custom field
 * @param {Object} fieldDefinition - The field definition
 * @param {Object} sessionUser - The user attempting the edit
 * @param {number} targetUserId - The user whose field is being edited
 * @returns {boolean} True if user can edit this field
 */
function canEditField(fieldDefinition, sessionUser, targetUserId) {
  if (!fieldDefinition || !sessionUser) {
    return false;
  }

  const isAdmin = sessionUser.role === "admin";
  const isSelf = sessionUser.id === Number(targetUserId);

  // Admins can edit all fields
  if (isAdmin) {
    return true;
  }

  // Admin-only fields can only be edited by admins
  if (fieldDefinition.isAdminOnly) {
    return false;
  }

  // Users can only edit their own fields
  if (!isSelf) {
    return false;
  }

  // User-editable field, editing their own profile
  return true;
}

/**
 * Filters field updates to only include fields the user can edit
 * @param {Object} fieldUpdates - Object with fieldName: value pairs
 * @param {Array} fieldDefinitions - Array of field definitions
 * @param {Object} sessionUser - The user attempting the edit
 * @param {number} targetUserId - The user whose fields are being edited
 * @returns {{allowed: Object, denied: Array<string>}} Allowed updates and list of denied field names
 */
function filterEditableFields(
  fieldUpdates,
  fieldDefinitions,
  sessionUser,
  targetUserId
) {
  const allowed = {};
  const denied = [];

  for (const [fieldName, value] of Object.entries(fieldUpdates)) {
    const fieldDef = fieldDefinitions.find((f) => f.fieldName === fieldName);

    // Skip unknown fields (they'll be ignored anyway)
    if (!fieldDef) {
      denied.push(fieldName);
      continue;
    }

    // Check if user can edit this field
    if (canEditField(fieldDef, sessionUser, targetUserId)) {
      allowed[fieldName] = value;
    } else {
      denied.push(fieldName);
    }
  }

  return { allowed, denied };
}

/**
 * Checks if a user can view a specific custom field
 * Note: Currently all fields are visible, but this provides extensibility
 * @param {Object} fieldDefinition - The field definition
 * @param {Object} sessionUser - The user attempting to view
 * @param {number} targetUserId - The user whose field is being viewed
 * @returns {boolean} True if user can view this field
 */
function canViewField(fieldDefinition, sessionUser, targetUserId) {
  if (!fieldDefinition || !sessionUser) {
    return false;
  }

  const isAdmin = sessionUser.role === "admin";
  const isSelf = sessionUser.id === Number(targetUserId);

  // Admins can view all fields
  if (isAdmin) {
    return true;
  }

  // Users can view their own fields
  if (isSelf) {
    return true;
  }

  // Future: Add workspace-level visibility rules here
  return false;
}

/**
 * Checks if a user can manage custom field definitions
 * Only instance admins can create/modify field definitions
 * @param {Object} sessionUser - The user attempting the operation
 * @returns {boolean} True if user can manage field definitions
 */
function canManageFieldDefinitions(sessionUser) {
  if (!sessionUser) {
    return false;
  }

  // Only instance admins can manage field definitions
  return sessionUser.role === "admin";
}

/**
 * Checks if a user can access another user's metadata
 * @param {Object} sessionUser - The user attempting access
 * @param {number} targetUserId - The user whose metadata is being accessed
 * @returns {boolean} True if access is allowed
 */
function canAccessUserMetadata(sessionUser, targetUserId) {
  if (!sessionUser) {
    return false;
  }

  const isAdmin = sessionUser.role === "admin";
  const isSelf = sessionUser.id === Number(targetUserId);

  // Admins can access any user's metadata
  if (isAdmin) {
    return true;
  }

  // Users can access their own metadata
  if (isSelf) {
    return true;
  }

  return false;
}

/**
 * Annotates field definitions with editability for a specific user
 * @param {Array} fieldDefinitions - Array of field definitions
 * @param {Object} sessionUser - The user viewing the fields
 * @param {number} targetUserId - The user whose fields are being viewed
 * @returns {Array} Field definitions with isEditable flag added
 */
function annotateFieldsWithPermissions(
  fieldDefinitions,
  sessionUser,
  targetUserId
) {
  return fieldDefinitions.map((field) => ({
    ...field,
    isEditable: canEditField(field, sessionUser, targetUserId),
    isVisible: canViewField(field, sessionUser, targetUserId),
  }));
}

module.exports = {
  canEditField,
  filterEditableFields,
  canViewField,
  canManageFieldDefinitions,
  canAccessUserMetadata,
  annotateFieldsWithPermissions,
};
