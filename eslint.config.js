const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { rules: { 'import/no-unresolved': 'off' } },
  { ignores: ['**/dist/**', '**/generated/**', '**/.expo/**', 'apps/api/uploads/**'] },
]);
