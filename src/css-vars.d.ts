import "react";

// Lets style objects carry CSS custom properties, e.g. style={{ "--sys-top": "32px" }}.
declare module "react" {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
