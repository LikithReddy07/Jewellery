import { PageTitle } from "../components/layout/PageTitle";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { copy } from "../lib/copy";

// Saved pieces (design 1.10 Saved). The saved store and its grid arrive with the catalogue
// increment; until then nothing can be saved, so the page shows its empty state.

export default function SavedPage() {
  return (
    <section data-surface="light" className="surface-ivory">
      <div className="wrap pb-s12 pt-s10 lg:pb-s13 lg:pt-s12">
        <PageTitle className="t-title text-ink">{copy.nav.saved}</PageTitle>
        <EmptyState
          motif="mango"
          className="mt-s11"
          title={copy.saved.empty.title}
          body={copy.saved.empty.body}
          actions={
            <ButtonLink to="/collections/" surface="light">
              {copy.actions.seeCollections}
            </ButtonLink>
          }
        />
      </div>
    </section>
  );
}
