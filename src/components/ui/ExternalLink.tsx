import { forwardRef, type AnchorHTMLAttributes } from "react";
import { FINE, useMediaQuery } from "../../lib/useMediaQuery";

// Every rendered external link goes through here (design 6.6, 11.2). It is a real <a href>, so
// long-press and copy work. On fine pointers it opens a new tab, so WhatsApp Web doesn't replace
// the page; on touch it has no target, so the universal link opens the app without leaving a
// blank tab behind. rel="noopener noreferrer" is set either way. Lint lets only this file and
// src/lib/open-external.ts set a target.

type ExternalLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "target" | "rel"> & { href: string };

export const ExternalLink = forwardRef<HTMLAnchorElement, ExternalLinkProps>(function ExternalLink({ href, children, ...rest }, ref) {
  const fine = useMediaQuery(FINE);
  return (
    <a ref={ref} href={href} rel="noopener noreferrer" target={fine ? "_blank" : undefined} {...rest}>
      {children}
    </a>
  );
});
