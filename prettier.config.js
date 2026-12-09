/** @type {import('prettier').Config} */
export default {
  endOfLine: "lf",
  semi: true,
  singleQuote: false,
  tabWidth: 2,
  trailingComma: "es5",
  printWidth: 80,
  plugins: ["prettier-plugin-tailwindcss", "prettier-plugin-packagejson"],
  tailwindStylesheet: "packages/ui/src/styles/globals.css",
  tailwindFunctions: ["cn", "cva"],
  arrowParens: "always",
};
