import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-e2e/**",
    // builds locais com outra pasta (start-strict: .next-design, .next-design-review)
    ".next-*/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // worktrees e arquivos locais do Claude Code (outras cópias do repositório)
    ".claude/**",
  ]),
]);

export default eslintConfig;
