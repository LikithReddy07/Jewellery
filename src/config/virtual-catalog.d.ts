// Types for the two modules the site:content plugin serves (configs/plugins/site-plugin.ts).

declare module "virtual:catalog" {
  const catalog: import("./content.types").Catalog;
  export default catalog;
}

declare module "virtual:catalog-issues" {
  /** Content warnings, for the DEV pill. Always empty in a build. */
  const issues: import("./content.types").Issue[];
  export default issues;
}
