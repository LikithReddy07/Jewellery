import path from "node:path";
import type { Plugin, ResolvedConfig } from "vite";
import type { Catalog, Issue } from "../../src/config/content.types.ts";
import { routeMeta } from "../../src/config/meta.ts";
import { formatIssues, validateContent } from "../../src/config/validate.ts";
import { plural } from "../../src/lib/copy.ts";
import { readContent } from "./content-files.ts";
import { fillMarker, headBlock } from "./html.ts";
import { addBuildTags, writePages } from "./pages.ts";

// The site plugin (design 4.6). `kanaka:content` reads and validates content/ once per build, and
// on every content or photo change in dev, then serves the result as two virtual modules:
// - virtual:catalog, the normalized catalog (the only way the app sees content);
// - virtual:catalog-issues, the warnings for the DEV pill (always [] in a build, so no issue text ships).
// Errors fail `vite build` with the full list. In dev the server always starts, and loading the
// catalog throws the same list instead, so Vite shows it in its error overlay.
// `kanaka:pages` (build only) adds the CSP and font preloads to index.html, then writes every
// route's HTML file, 404.html, the link-preview images, sitemap.xml and robots.txt (design 5).

export interface KanakaSiteOptions {
  /** The repository root, which holds content/. */
  root: string;
  /** configs/site.json */
  site: { base: string; siteUrl: string };
}

const CATALOG_ID = "virtual:catalog";
const ISSUES_ID = "virtual:catalog-issues";
const WATCH_DEBOUNCE_MS = 150;

/** Today in Asia/Kolkata, the business's calendar, whatever the build machine's zone is. */
function todayInKolkata(): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(
    new Date(),
  );
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** A heading plus one line per issue. Pass errors and warnings separately. */
function summary(issues: readonly Issue[]): string {
  const n = issues.length;
  const head = issues.some((i) => i.severity === "error")
    ? `Content check failed with ${plural(n, "1 error", "{n} errors")}:`
    : `Content check: ${plural(n, "1 warning", "{n} warnings")}, which don't stop the build:`;
  return `${head}\n${formatIssues(issues)}`;
}

export function kanakaSite(options: KanakaSiteOptions): Plugin[] {
  let config: ResolvedConfig;
  let catalog: Catalog | null = null;
  let errors: Issue[] = [];
  let warnings: Issue[] = [];

  async function loadAll(): Promise<void> {
    const snapshot = await readContent(options.root, config.publicDir, options.site);
    const result = validateContent(snapshot.files, snapshot.assets, todayInKolkata());
    catalog = result.catalog;
    errors = result.issues.filter((i) => i.severity === "error");
    warnings = result.issues.filter((i) => i.severity === "warn");
  }

  /** Dev only: a read failure (not a content mistake) still mustn't stop the server. */
  async function loadForServe(): Promise<void> {
    try {
      await loadAll();
    } catch (e) {
      catalog = null;
      warnings = [];
      errors = [{ file: "content/", path: "", message: `The content couldn't be read: ${e instanceof Error ? e.message : String(e)}`, severity: "error" }];
    }
  }

  const content: Plugin = {
    name: "kanaka:content",

    configResolved(resolved) {
      config = resolved;
    },

    async buildStart() {
      if (config.command === "build") await loadAll();
      else await loadForServe();
      if (warnings.length > 0) this.warn(summary(warnings));
      // A content mistake isn't a code bug, so the build prints the list without a stack trace.
      if (errors.length > 0 && config.command === "build") this.error({ message: summary(errors), stack: "" });
    },

    resolveId(id) {
      return id === CATALOG_ID || id === ISSUES_ID ? `\0${id}` : null;
    },

    load(id) {
      if (id === `\0${CATALOG_ID}`) {
        // The overlay shows the list; a stack trace into Vite would only add noise.
        if (!catalog) throw Object.assign(new Error(summary(errors)), { stack: "" });
        return `export default ${JSON.stringify(catalog)};`;
      }
      if (id === `\0${ISSUES_ID}`) return `export default ${JSON.stringify(config.command === "serve" ? warnings : [])};`;
      return null;
    },

    configureServer(server) {
      const watched = [path.join(options.root, "content"), path.join(config.publicDir, "photos")];
      server.watcher.add(watched);
      const inWatched = (file: string) => watched.some((dir) => file === dir || file.startsWith(dir + path.sep));
      let timer: ReturnType<typeof setTimeout> | undefined;

      const refresh = async () => {
        await loadForServe();
        const logger = server.config.logger;
        if (errors.length > 0) logger.error(summary(errors), { timestamp: true });
        if (warnings.length > 0) logger.warn(summary(warnings), { timestamp: true });
        if (errors.length === 0 && warnings.length === 0) logger.info("Content check passed.", { timestamp: true });
        const graph = server.environments.client.moduleGraph;
        for (const id of [CATALOG_ID, ISSUES_ID]) {
          const mod = graph.getModuleById(`\0${id}`);
          if (mod) graph.invalidateModule(mod);
        }
        // The reload either renders the fixed content or shows the overlay again.
        server.ws.send({ type: "full-reload" });
      };
      const onChange = (file: string) => {
        if (!inWatched(file)) return;
        clearTimeout(timer);
        timer = setTimeout(() => void refresh(), WATCH_DEBOUNCE_MS);
      };
      for (const event of ["add", "change", "unlink", "addDir", "unlinkDir"] as const) server.watcher.on(event, onChange);
    },

    // Serve and build: the home meta goes between the kn:head markers (design 5.2). The pages step
    // later swaps in each route's own block, so the markers stay.
    transformIndexHtml(page) {
      if (!catalog) return page;
      const filled = fillMarker(page, "head", headBlock(routeMeta({ kind: "home", path: "" }, catalog), catalog.site));
      if (filled === null) throw new Error("index.html is missing the <!--kn:head--> markers.");
      return filled;
    },
  };

  const pages: Plugin = {
    name: "kanaka:pages",
    apply: "build",

    // After Vite has added the entry script and CSS, so the CSP can go before all of them (design 5.7).
    transformIndexHtml: {
      order: "post",
      handler(page, ctx) {
        // Fail closed: a page without the CSP must never be written.
        if (!ctx.bundle) throw new Error("The CSP and font preloads need the bundle, which only vite build provides.");
        return addBuildTags(page, config.base, ctx.bundle);
      },
    },

    // Runs once Vite has written dist/. Any throw fails `vite build` with a non-zero exit (design 5.8).
    writeBundle: {
      sequential: true,
      order: "post",
      async handler(output, bundle) {
        // buildStart has already failed the build when the content has errors.
        if (!catalog) throw new Error("The pages step has no catalog to write.");
        await writePages({
          catalog,
          dist: output.dir ?? path.resolve(config.root, config.build.outDir),
          assetBase: config.base,
          publicDir: config.publicDir,
          ogBase: path.join(options.root, "content", "brand", "og-base.png"),
          bundle,
          keepManifest: process.env.KANAKA_KEEP_MANIFEST === "1",
        });
      },
    },
  };

  return [content, pages];
}
