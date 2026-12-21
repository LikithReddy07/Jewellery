/** A primary click with no modifier: the one a link handles in place (the others open tabs and windows). */
export function plainClick(e: { button: number; metaKey: boolean; altKey: boolean; ctrlKey: boolean; shiftKey: boolean }): boolean {
  return e.button === 0 && !e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey;
}
