import js from "@eslint/js";
import prettier from "eslint-plugin-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", ".claude/worktrees"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: {
        ...globals.browser,
        React: "readonly",
        JSX: "readonly",
      },
      parserOptions: {
        project: ["./tsconfig.app.json", "./tsconfig.node.json"],
        tsconfigRootDir: import.meta.dirname,
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      prettier: prettier,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-deprecated": "warn",
      "prettier/prettier": "off", // Disable prettier rule to avoid conflicts
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
    },
  },
  // The engine also has to run on a server, so it only imports its own files
  {
    files: ["src/engine/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!\\./)|\\.\\.",
              message: "src/engine may only import its own files.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        "window",
        "document",
        "localStorage",
        "sessionStorage",
        "navigator",
        "globalThis",
        // Time, chance and the network would make a game impossible to replay
        "Date",
        "performance",
        "setTimeout",
        "setInterval",
        "crypto",
        "fetch",
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message: "Use the seeded generator in utils/random.ts.",
        },
      ],
    },
  },
  // Files in the engine's folders may also go up one level, but no further
  {
    files: ["src/engine/*/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!\\.\\.?/(?!.*\\.\\.))",
              message: "src/engine may only import its own files.",
            },
          ],
        },
      ],
    },
  },
  // Engine tests may import the test runner too. The parity test also plays the
  // old reducer, and goes away with it
  {
    files: ["src/engine/tests/*.test.ts"],
    ignores: ["src/engine/tests/parity.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?!vitest$|\\.\\.?/(?!.*\\.\\.))",
              message: "src/engine may only import its own files.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/engine/tests/parity.test.ts"],
    rules: { "no-restricted-imports": "off" },
  }
);
