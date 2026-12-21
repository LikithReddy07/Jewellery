import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { MagneticLabel } from "../cursor/Magnetic";
import { buttonClass, type ButtonStyle } from "./button-styles";
import { PageLink, type PageLinkProps } from "./PageLink";

// Pill buttons (design 1.8): gold on dark, noir on ivory, or outlined. The label sits in its own
// span so it can lift on hover while the gold sheen sweeps behind it. Inside a Magnetic wrapper the
// label's content leans with the pointer too (design 7.2 moment 8).

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Omit<ButtonStyle, "className"> {
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, surface, block, className, icon, children, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={buttonClass({ variant, surface, block, className })} {...rest}>
      <span className="btn-label">
        <MagneticLabel>
          {icon}
          {children}
        </MagneticLabel>
      </span>
    </button>
  );
});

interface ButtonLinkProps extends PageLinkProps, Omit<ButtonStyle, "className"> {
  icon?: ReactNode;
}

/** An in-app link that looks like a button. */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant, surface, block, className, icon, children, ...rest },
  ref,
) {
  return (
    <PageLink ref={ref} className={buttonClass({ variant, surface, block, className })} {...rest}>
      <span className="btn-label">
        <MagneticLabel>
          {icon}
          {children}
        </MagneticLabel>
      </span>
    </PageLink>
  );
});
