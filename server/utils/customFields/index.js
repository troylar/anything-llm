/**
 * Custom Fields Utilities
 * Barrel export for validation and permission utilities
 */

const validation = require("./validation");
const permissions = require("./permissions");

module.exports = {
  ...validation,
  ...permissions,
};
