import js from "@eslint/js";
import prettier from "eslint-plugin-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

// A bot file may import its own files and the engine's public names, but never
// the whole game
const botImports = (engine, own) => ({
  paths: [
    {
      name: engine,
      importNames: ["Game", "Series"],
      message: "A bot gets a PlayerView, never the whole game.",
    },
  ],
  patterns: [
    {
      regex: `^(?!${own}(?!.*\\.\\.)|${engine.replaceAll(".", "\\.")}$)`,
      message: "src/bots may only import itself and src/engine.",
    },
  ],
});

// The loop may import its own files, the engine and the bots
const loopImports = (up, own) => ({
  patterns: [
    {
      regex: `^(?!${own}(?!.*\\.\\.)|${up}(engine|bots)$)`,
      message: "src/loop may only import itself, src/engine and src/bots.",
    },
  ],
});

export default tseslint.config(
  {
    ignores: ["dist", ".claude/worktrees", "playwright-report", "test-results"],
  },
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
        project: [
          "./tsconfig.app.json",
          "./tsconfig.node.json",
          "./tsconfig.e2e.json",
        ],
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
  // Engine tests may import the test runner too
  {
    files: ["src/engine/tests/*.test.ts"],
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
  // A screen is given one seat's view, never the whole game
  {
    files: ["src/{components,hooks,pages,store}/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/engine",
              importNames: ["Game", "Series", "createGame", "createSeries"],
              message: "A screen gets a PlayerView, never the whole game.",
            },
          ],
        },
      ],
    },
  },
  // A bot knows only what its view tells it
  {
    files: ["src/bots/**/*.ts"],
    ignores: ["src/bots/tests/**"],
    rules: {
      "no-restricted-imports": ["error", botImports("../engine", "\\./")],
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message: "Use the random state the bot is given.",
        },
      ],
    },
  },
  // Files in the bots' folders reach the engine from one level further down
  {
    files: ["src/bots/*/*.ts"],
    ignores: ["src/bots/tests/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        botImports("../../engine", "\\.\\.?/"),
      ],
    },
  },
  // The loop is given its clock and its seed, and knows nothing of the screen
  {
    files: ["src/loop/**/*.ts"],
    ignores: ["src/loop/tests/**"],
    rules: {
      "no-restricted-imports": ["error", loopImports("\\.\\./", "\\./")],
      "no-restricted-globals": [
        "error",
        "window",
        "document",
        "localStorage",
        "sessionStorage",
        "navigator",
        "Date",
        "performance",
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "requestAnimationFrame",
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message: "The loop's seed is passed in.",
        },
      ],
    },
  },
  // Files in the loop's folders reach the others from one level further down
  {
    files: ["src/loop/*/*.ts"],
    ignores: ["src/loop/tests/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        loopImports("\\.\\./\\.\\./", "\\.\\.?/"),
      ],
    },
  }
);
