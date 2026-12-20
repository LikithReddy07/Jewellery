import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

// Syntax bans for app code (design 11.2, 13.1). The selectors match the attribute or the
// assignment itself, so a value hidden in a conditional or a variable is still caught.
const rawHtml = "No raw HTML. Render text through React.";
const htmlBans = [
  { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: rawHtml },
  { selector: "AssignmentExpression[left.property.name='innerHTML']", message: rawHtml },
  { selector: "AssignmentExpression[left.property.name='outerHTML']", message: rawHtml },
  { selector: "CallExpression[callee.property.name='insertAdjacentHTML']", message: rawHtml },
];
const targetBans = [
  { selector: "JSXAttribute[name.name='target']", message: "Use ExternalLink for links that open a new tab." },
  { selector: "AssignmentExpression[left.property.name='target']", message: "Only open-external.ts may set a link target." },
];
const popLayout = "popLayout injects a <style> element, which the CSP blocks.";
const motionBans = [
  { selector: "JSXAttribute[name.name='mode'][value.value='popLayout']", message: popLayout },
  { selector: "JSXAttribute[name.name='mode'] > JSXExpressionContainer > Literal[value='popLayout']", message: popLayout },
];

export default tseslint.config(
  { ignores: ["dist", "photos-inbox"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "no-console": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", ...htmlBans, ...targetBans, ...motionBans],
    },
  },
  {
    // The only two places allowed to open a new tab. A later block replaces the rule's options,
    // so the raw-HTML and popLayout bans still apply here.
    files: ["src/components/ui/ExternalLink.tsx", "src/lib/open-external.ts"],
    rules: {
      "no-restricted-syntax": ["error", ...htmlBans, ...motionBans],
    },
  },
  {
    // The Vite config and build plugins run in Node. They report only through Vite
    // (this.warn, this.error), so console stays banned.
    files: ["configs/**/*.ts"],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      "no-console": "error",
    },
  },
  {
    // Content scripts (npm run photos, npm run og-base) print their own summaries.
    files: ["scripts/**/*.mjs"],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      "no-console": "off",
    },
  }
);
