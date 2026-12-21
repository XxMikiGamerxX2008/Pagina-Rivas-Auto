export default [
  {
    // Este config solo aplica a `apps/web`. El panel tiene su propio ESLint en
    // `apps/admin/eslint.config.js`, así que no hace falta excluirlo de acá.
    ignores: ["dist/**", "node_modules/**", "test-results/**", "playwright-report/**"],
  },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: {
        window: "readonly",
        document: "readonly",
        localStorage: "readonly",
        console: "readonly",
        crypto: "readonly",
        FormData: "readonly",
        Intl: "readonly",
        getComputedStyle: "readonly",
        fetch: "readonly",
      },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-undef": "error",
      eqeqeq: ["error", "smart"],
      "prefer-const": "warn",
    },
  },
];
