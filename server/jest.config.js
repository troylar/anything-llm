module.exports = {
  testEnvironment: 'node',
  coveragePathIgnorePatterns: ['/node_modules/'],
  testMatch: ['**/__tests__/**/*.test.js'],
  verbose: true,
  collectCoverageFrom: [
    'models/**/*.js',
    'endpoints/**/*.js',
    'utils/**/*.js',
    '!**/node_modules/**',
  ],
};
