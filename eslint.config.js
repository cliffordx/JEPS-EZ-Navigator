import ts from "typescript-eslint";
export default [
  { ignores: ["dist/**", "docs/research/**", "handoff/**", "test-results/**"] },
  ...ts.configs.recommended,
];
