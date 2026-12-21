// The system share sheet for "Share with family" (design 6.8). Call it straight from the click, so
// the sheet gets the click's user activation.
// - "shared": the sheet opened and the visitor picked a target.
// - "cancelled": they closed the sheet (AbortError). Nothing else happens.
// - "fallback": no Web Share, the browser can't share this URL, or any other error. The caller
//   offers "Send on WhatsApp" and "Copy link" instead.

export type ShareOutcome = "shared" | "cancelled" | "fallback";

export async function shareLinkNatively(data: { title: string; text: string; url: string }): Promise<ShareOutcome> {
  if (typeof navigator.share !== "function") return "fallback";
  if (typeof navigator.canShare === "function" && navigator.canShare({ url: data.url }) === false) return "fallback";
  try {
    await navigator.share(data);
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "fallback";
  }
}
