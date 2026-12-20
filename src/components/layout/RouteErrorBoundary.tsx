import { Component, type ReactNode } from "react";
import { copy } from "../../lib/copy";
import { readKey, writeKey } from "../../lib/storage";
import { Kolam } from "../motifs/Kolam";
import { Button } from "../ui/Button";
import { PageTitle } from "./PageTitle";

// A page that fails to load or render (design 11.1). The shell (header, tabs, footer) stays usable.
// A chunk that fails to import, usually because a new deploy replaced its hash, reloads the page
// once per session to pick up the new files; after that the boundary shows routeError.* with Try
// again. Production logs nothing.

const RELOADED_KEY = "jw.reloaded";

/** Chrome, Safari and Firefox word a failed dynamic import differently; Vite adds its preload error. */
function isChunkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload/i.test(error.message);
}

interface State {
  error: unknown;
}

export class RouteErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown): void {
    if (isChunkError(error) && readKey(RELOADED_KEY, "session") === null && writeKey(RELOADED_KEY, "1", "session")) {
      window.location.reload();
    }
  }

  private retry = () => {
    // A failed import stays failed in this document, so a chunk error needs a fresh load.
    if (isChunkError(this.state.error)) window.location.reload();
    else this.setState({ error: null });
  };

  render() {
    if (this.state.error === null) return this.props.children;
    return (
      <section data-surface="light" className="surface-ivory relative overflow-hidden">
        <Kolam size={180} tone="ink" className="pointer-events-none absolute -right-10 -top-10 opacity-[0.08]" />
        <div className="wrap py-s12 lg:py-s13">
          <PageTitle className="t-title max-w-[16em] text-ink">{copy.routeError.title}</PageTitle>
          <p className="t-lead mt-s5 max-w-measure text-ink-2">{copy.routeError.body}</p>
          <Button surface="light" className="mt-s8" onClick={this.retry}>
            {copy.routeError.retry}
          </Button>
        </div>
      </section>
    );
  }
}
