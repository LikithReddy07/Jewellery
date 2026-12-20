/** Joins class names, skipping the empty ones: cx("btn", active && "is-active"). */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
