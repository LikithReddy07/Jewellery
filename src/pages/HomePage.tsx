import { site } from "../config/catalog";

// The home page (design 1.10 Home). A stub until the home increment; the name comes from
// content/site.json.
export default function HomePage() {
  return (
    <section data-surface="dark" className="surface-noir flex min-h-svh items-center">
      <div className="wrap w-full">
        <h1 className="t-display-xl gold-text">{site.brand.name}</h1>
      </div>
    </section>
  );
}
