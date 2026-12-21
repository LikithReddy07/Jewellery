import { Fragment } from "react";
import { copy } from "../../lib/copy";
import { PageLink } from "../ui/PageLink";

// The trail above a page title on dark bands (design 1.10 Collection): Home / Collections / name,
// in `small`. The last crumb is the page itself, marked aria-current.

export interface Crumb {
  label: string;
  /** In-app path; the last crumb has none. */
  to?: string;
}

export function Breadcrumb({ crumbs, className }: { crumbs: readonly Crumb[]; className?: string }) {
  return (
    <nav aria-label={copy.shell.breadcrumb} className={className}>
      <ol className="t-small flex flex-wrap items-center gap-x-s2 text-cream-2">
        {crumbs.map((crumb, i) => (
          <Fragment key={crumb.label}>
            {i > 0 && (
              <li aria-hidden="true" className="text-gold-ink/60">
                /
              </li>
            )}
            <li>
              {crumb.to ? (
                <PageLink to={crumb.to} className="inline-flex min-h-[44px] items-center hover:text-ivory">
                  {crumb.label}
                </PageLink>
              ) : (
                <span aria-current="page" className="text-ivory">
                  {crumb.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
