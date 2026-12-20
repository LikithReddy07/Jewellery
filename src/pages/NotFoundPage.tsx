import { Link } from "react-router";

// Unknown paths and unknown slugs (design 2.1). The arch, the swinging coin and the WhatsApp
// action arrive with the info pages; the copy moves to src/lib/copy.ts with the content pipeline.
export default function NotFoundPage() {
  return (
    <section data-surface="dark" className="surface-noir flex min-h-svh items-center">
      <div className="wrap w-full py-s12">
        <h1 className="t-display gold-text max-w-[13em]">This one isn’t in the showcase</h1>
        <p className="t-lead mt-s6 max-w-measure text-cream-2">
          The link may be old, or the piece has gone back to the locker.
        </p>
        <Link
          to="/"
          className="t-small mt-s8 inline-flex min-h-[44px] items-center text-gold-ink underline decoration-1 underline-offset-4 hover:decoration-2"
        >
          Go home
        </Link>
      </div>
    </section>
  );
}
