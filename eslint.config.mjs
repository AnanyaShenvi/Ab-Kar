import js from "@eslint/js";
import ts from "typescript-eslint";
export default [
  { ignores: [".next*/**","apps/mobile/build/**","apps/mobile/.dart_tool/**", "node_modules/**", "next-env.d.ts"] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    languageOptions: {
      globals: Object.fromEntries(
        [
          "process",
          "console",
          "Buffer",
          "document",
          "window",
          "location",
          "fetch",
          "URL",
          "innerWidth",
          "setTimeout",
        ].map((k) => [k, "readonly"]),
      ),
    },
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
];

