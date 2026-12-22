# jewellery

The website for a Bengaluru business that rents one-gram gold jewellery for functions. Customers browse collections, occasions and complete looks, add pieces to a bag, choose their function date, and send the booking request on WhatsApp with the message already written.

It is a React 18, TypeScript, Vite 6 and Tailwind CSS 3 app, with Framer Motion for the animations and React Router for real page addresses. GitHub Actions builds it and publishes it to GitHub Pages.

"Kanaka" is its working name (see "Renaming the business"). Everything customers read comes from the JSON files in `content/` and the photos in `public/photos/`. Adding a collection, piece, occasion or look needs no code changes; [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md) explains each step.

## Requirements

- Node.js 22. The version is in `.nvmrc`, so `nvm use` selects it. CI reads the same file.
- npm. Dependencies are pinned to exact versions, and `package-lock.json` is committed.
- Google Chrome, only for `npm run og-base` (see "Link previews"). The script looks for it in `~/Applications/Google Chrome.app`; set `CHROME_PATH` to use another copy.

## Getting started

```bash
nvm use       # switch to Node 22 from .nvmrc
npm ci        # install the exact versions from package-lock.json
npm run dev   # dev server at http://localhost:5173/jewellery/
```

In `npm run dev`, a content mistake shows as an error overlay in the browser, and saving the fixed file brings the page back. Warnings, such as placeholders that still need real values, are listed in the DEV pill at the bottom left.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts the Vite dev server with hot reload at http://localhost:5173/jewellery/. It listens on this machine only. |
| `npm run build` | Type-checks with `tsc -b`, checks everything in `content/`, and bundles into `dist/`. It then writes an HTML file for every page, `404.html`, the link-preview images, `sitemap.xml` and `robots.txt`. A content error stops the build with exit code 1 and a list of what to fix. |
| `npm run localServer` | Runs the build, then serves `dist/` with the local server at http://127.0.0.1:3000/jewellery/. |
| `npm run preview` | Serves an existing `dist/` with `vite preview` at http://localhost:4173/jewellery/. Run `npm run build` first. |
| `npm run lint` | Runs ESLint with `configs/eslint.config.js`. |
| `npm run photos` | Turns the photos in `photos-inbox/` into the 4:5 WebP files the site serves. See "Photos" in the content guide. |
| `npm run og-base` | Captures `content/brand/og-base.png`, the base image of every link preview, from the running dev server. See "Link previews". |

## Pages

Every path sits under the base path, `/jewellery/`, and ends with `/`.

| Path | Page |
|---|---|
| `/` | Home: the lamp hero, the "What's the function?" picker, the gold-versus-rent meter, the collection runway, looks, how renting works, reviews and questions |
| `/collections/` and `/collections/<slug>/` | All collections, and one collection with filters and sort |
| `/occasions/` and `/occasions/<slug>/` | Shop by occasion, and the pieces for one occasion |
| `/looks/` and `/looks/<slug>/` | Complete looks (pieces chosen to go together for one occasion), and one look |
| `/piece/<slug>/` | One piece: photos, rent, deposit, Add to bag and Ask about this piece |
| `/bag/` | The bag and the booking form. `/bag/?items=H012,E004` shows pieces someone shared. |
| `/saved/` | Pieces saved with the heart |
| `/how-it-works/` and `/faq/` | How renting works with the policies, and questions |
| `/visit/` | The studio, only while `studio.enabled` is true |

Any other path shows the 404 page.

## How booking works

1. Customers add up to 20 pieces to the bag. In the bag they choose the occasion and the function date, check the collect and return dates (the day before and the day after, by default), pick delivery or pickup with an area, and enter their name and an optional note.
2. The bag shows the estimated rent, any extra days, any look set price, the refundable deposit and the advance, all marked as estimates that are confirmed on WhatsApp.
3. **Send booking request** checks every field, then opens `https://wa.me/<contact.whatsapp>?text=<message>`. **Copy message** copies the same text. **Share with family** sends a link that holds only the piece codes.

The message for two pieces, delivered to Jayanagar for a wedding on 13 February 2027:

```
Hi Kanaka! I'd like to book these for my wedding.

1. Lakshmi Kasina Sara (H012) · ₹1,499
https://likithreddy07.github.io/jewellery/piece/lakshmi-kasina-sara/
2. Ruby Kemp Jhumkis (E004) · ₹399
https://likithreddy07.github.io/jewellery/piece/ruby-kemp-jhumkis/

Function date: Sat 13 Feb 2027
Collect: Fri 12 Feb · Return: Sun 14 Feb
Home delivery to Jayanagar
Estimated rent ₹1,898 · Refundable deposit ₹5,000
Name: Priya
Note: Saree is maroon with a gold border
```

Extra days add a line such as `Extra days: 1 (+₹318)`, and a look's set price adds `Set price: {look} (−₹…)`. The business replies in the chat to confirm the pieces and the advance.

## Personalize

Most of what customers read comes from `content/site.json`. Each collection, piece, occasion and look has its own file (see the content guide). `npm run build` fails on mistakes with a message that names the file and the field. Placeholders give warnings, which never stop the build, and `npm run dev` lists the same warnings in the DEV pill.

Search for `TODO(personalize)` to find every placeholder:

```bash
grep -rn "TODO(personalize)" content public
```

It lists the `todo` entries in `content/site.json` and the favicon:

| Placeholder | What to do |
|---|---|
| `brand.name`, `brand.tagline` and `brand.description` | The business name is a working name. See "Renaming the business" below. After changing the tagline, run `npm run og-base` (see "Link previews"). |
| `contact.whatsapp` | The business WhatsApp number. Until it changes, requests go to `910000000000`, which isn't a real number, and the build warns. |
| `contact.instagram` | The handle without `@`. The placeholder, `your.handle`, is never linked. |
| `service.areas` and `service.hours` | The city, Bengaluru, is real. The areas and the hours are placeholders. |
| `studio` | Set `enabled` to `true` and fill in the address if there is a studio for trial visits. |
| `booking.rentalDays` and `booking.advancePercent` | 3 days and 30% are placeholders. |
| `meter.goldRate22kPerGram` and `meter.goldRateDate` | The gold rate the home meter compares against. Update it before launch; the build warns once the date is more than 30 days old. |
| Every policy body | Write the real policies. Each placeholder paragraph starts with "Placeholder:". |
| FAQ answers marked Placeholder | Write the real answers. They start with "Placeholder:". |
| `reviews` | Replace them with real ones, or remove them. An empty list hides the reviews section. |
| `seo.indexable` | Set it to `true` at launch, so search engines may list the site. |
| `showDemoNotice` | Set it to `false` when the demo content is gone. |
| `public/favicon.svg` | Replace it with the real logo, as an SVG with a square `viewBox`. It is the only icon file. |

When an item is done, delete its line from `todo`. The build warns while the list has entries.

Also before launch:

- Replace the demo collections, occasions, looks and pieces. Every demo file has `"demo": true`, and the build counts them ("45 demo entries are still in content/"). Delete the flag, or the file, as each one becomes real.
- Replace the photos. They are all placeholders: stock photos credited in `CREDITS.md`, and placeholder art. Update `CREDITS.md` to match.
- Check `configs/site.json` if the GitHub account or the repository name isn't `likithreddy07/jewellery` (see "Base path").

### Renaming the business

The name is set in one place: `brand.name` in `content/site.json`. Page titles, link previews, the header, the footer and every WhatsApp message take it from there. Apart from the link-preview base in `content/brand/`, which step 2 remakes, no other file in `content/`, `src/` or `configs/` holds the name. Page addresses and piece codes don't contain it either, so links keep working after a rename. "Kanaka" in this README and the content guide is only the working name used as an example.

1. Change `brand.name`. If the new name is long, also set `brand.shortName` for the header and the link-preview image; the build stops with a message when it's needed (see "The wordmark").
2. With `npm run dev` running, run `npm run og-base`, so the link-preview base shows the new name (see "Link previews").
3. Run `npm run build`. It warns while `content/brand/og-base.png` still shows the old name.

### `content/site.json`

Text limits count characters. Text can't start or end with a space, and can't hold line breaks or hidden characters; lists such as `body` and `a` take one paragraph per entry.

| Field | What it does |
|---|---|
| `brand.name` | The business name, 1–30 characters. Page titles, the WhatsApp messages ("Hi Kanaka! …") and the footer's copyright line use it, and so do the header and footer wordmarks unless `brand.shortName` is set. |
| `brand.shortName` | Optional, 1–16 characters. A shorter name for the header wordmark and the link-preview image, for when `brand.name` is too long (see "The wordmark" below). |
| `brand.tagline` | 1–80 characters. Shown in the footer and on the link-preview image. |
| `brand.description` | 50–160 characters. The home page's description in search results and link previews. |
| `contact.whatsapp` | The number that receives bookings: digits only, with the country code and no `+`, like `919876543210`. Every WhatsApp button uses it. |
| `contact.instagram` | The Instagram username without `@`: a–z, 0–9, dot and underscore, up to 30 characters. The menu and the footer link to it once it isn't the placeholder. |
| `contact.phoneDisplay` | Optional. How the number is written in the Copy message dialog, like `+91 98765 43210` (digits, spaces, `+` and `-`). Without it the dialog shows `+` and `contact.whatsapp`. |
| `service.city` | 1–40 characters. Shown in the footer, the menu, the booking form and the link-preview image. |
| `service.areas` | 1–30 different areas of 2–40 characters. The footer and the menu list them, and the booking form offers them as quick picks for the delivery area. |
| `service.hours` | 1–80 characters. Shown in the footer and the menu. |
| `service.delivery` and `service.pickup` | Which handover options the booking form offers. At least one must be `true`. The link-preview image mentions delivery while `service.delivery` is `true`. |
| `studio.enabled` | `true` adds the Visit page (`/visit/`) and its links in the header, the menu and the footer. |
| `studio.name`, `studio.address` and `studio.hours` | Required while the studio is enabled: 1–60, 10–200 and 1–80 characters. The build warns while the address is the placeholder. |
| `studio.mapsUrl` | Optional. An `https` link on maps.app.goo.gl, goo.gl, google.com, www.google.com, maps.google.com, www.google.co.in or maps.apple.com, shown as Open in Maps. The build warns while it is the placeholder and the studio is enabled. |
| `studio.note` | Optional, up to 200 characters. The line under the Visit page's title. |
| `booking.rentalDays` | 1–7. The rental period every price covers, as in "₹1,499 for 3 days". The default booking (collect the day before, return the day after) spans 3 days, so a smaller number adds extra days to every booking, and the build warns. |
| `booking.advancePercent` | 0–100. The advance that blocks the dates, shown in the bag's estimate and in How it works. |
| `meter.goldRate22kPerGram` | The 22K gold rate in whole rupees per gram (1,000–50,000). The home meter compares buying that much gold with renting. |
| `meter.goldRateDate` | The date of that rate, as `YYYY-MM-DD` and not in the future. Shown under the meter; the build warns once it is more than 30 days old. |
| `meter.minGrams`, `meter.maxGrams`, `meter.stepGrams` and `meter.defaultGrams` | The slider's range, step and starting point, 1–1000 grams each. The minimum must be below the default, the default below the maximum, and the step must divide both gaps. |
| `meter.tiers` | 1–6 entries of `{ "uptoGrams", "rent", "label" }`: the rent and the line (4–60 characters) shown for weights up to `uptoGrams`. Grams and rent must go up from one tier to the next, and the last tier must reach `maxGrams`. |
| `policies` | `{ "id", "title", "body" }` for each of `deposit`, `damage`, `late-return`, `cancellation`, `id-check` and `cleaning`, once each. Titles are 2–40 characters, and `body` holds 1–4 paragraphs of 20–400. How it works shows them, and `/how-it-works/#deposit` (or any other id) links straight to one. |
| `faq` | 1–40 questions of `{ "group", "q", "a" }`. `group` is `booking`, `money`, `delivery` or `care`; `q` is 5–140 characters; `a` holds 1–3 paragraphs of 10–500. The FAQ page groups them, and the home page shows the first four. An answer that mentions the advance with a percentage other than `booking.advancePercent` gives a warning. |
| `reviews` | 0–6 reviews of `{ "quote", "name", "occasion", "area" }`: a 20–160 character quote, a name and an area of up to 30, and an occasion's slug. An empty list hides the section. |
| `home.eyebrow` | 1–48 characters. The small line above the hero headline. |
| `home.headline` | Exactly 3 lines of 1–12 characters, and each line must fit the hero. See "Writing a headline that fits" in the content guide. |
| `home.sub` | 20–100 characters under the headline. A `₹` amount in it must equal the cheapest piece's rent, and a day count must equal `booking.rentalDays`, or the build warns. |
| `home.heroPhoto` | The hero photo, `{ "src", "alt", "credit" }`, with the same rules as every photo (content guide). The link previews of the home page and the general pages use it too. |
| `home.glints` | Optional. Up to 12 `[x, y]` points, each from 0.05 to 0.95 as a fraction of the photo, where the lamp makes the hero photo glint. Laptops show all of them and phones the first four. Without it, a default set is used. |
| `home.promises` | Exactly 4 lines of 4–48 characters, in the strip under the hero. |
| `seo.indexable` | `false` keeps every page out of search results with a `noindex` tag. Set it to `true` at launch. The bag, Saved and 404 pages always stay out. |
| `seo.homeTitle` | 10–60 characters. The home page's title after the brand: "Kanaka · Temple jewellery on rent in Bengaluru". |
| `showDemoNotice` | `true` shows the strip above the header that says the site is a demo with placeholder content. |
| `todo` | The placeholders still to replace. Every entry starts with `TODO(personalize):`. |

UI wording that isn't content, such as button labels, form errors and empty states, lives in `src/lib/copy.ts`.

### The wordmark

The header, the footer and the link-preview image set the name in capitals, in the display face, with wide letter spacing. The build measures it with the font's own letter widths: it must fit 11.5em in the phone header (at 0.28em spacing) and 12.5em in the link preview (at 0.24em). "Kanaka" is 6.07em wide and "Sri Lakshmi" 9.56em. A longer name stops the build:

```
✖ content/site.json › brand.name: "brand.name" ("Swarna Alankara") is 14.70em wide; the phone header fits 11.5em. Add a shorter "brand.shortName" (1–16 characters) for the header and link previews.
```

Set `brand.shortName` (here `"Swarna"`) and keep the full name in `brand.name`. Page titles and WhatsApp messages still use `brand.name`. When `brand.shortName` is set, the build measures it instead, and asks for a shorter one if it doesn't fit. Run `npm run og-base` after changing either.

### `configs/site.json`

| Field | What it does |
|---|---|
| `base` | The path the site is served under. It starts and ends with `/`: `/jewellery/` on GitHub Pages, `/` on a custom domain. |
| `siteUrl` | The site's full address, `https://` and ending with `/`. Its path must equal `base`. Canonical links, link previews, the sitemap, share links and the piece links in WhatsApp messages start with it. |

## Link previews

Every page has its own link preview: a title, a description and a 1200×630 JPEG in `dist/og/`. The image shows the page's photo inside a gold temple arch, the wordmark above it, the tagline on the left and the city on the right. The photo and the wordmark sit inside the centre square, because WhatsApp sometimes crops previews to a square.

The build makes these images from `content/brand/og-base.png`, which holds everything except the photo. `npm run og-base` captures that file from a template page in the dev server, with the real fonts, and records the name, tagline and city it showed in `content/brand/og-base.json`:

```bash
npm run dev       # in one terminal
npm run og-base   # in another
npm run build     # remakes the previews
```

Run it again after changing `brand.name`, `brand.shortName`, `brand.tagline` or `service.city`; the build warns until you do. Also run it after changing `service.delivery`, which the image mentions but the record doesn't track, so the build can't warn about it.

- If the dev server isn't on port 5173 (Vite moves to 5174 when 5173 is busy), set `DEV_ORIGIN`, for example `DEV_ORIGIN=http://localhost:5174 npm run og-base`.
- If Chrome is somewhere else, set `CHROME_PATH` to the Chrome program, for example `CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run og-base`.
- The script checks that the template loaded its fonts and that the capture isn't blank. If either check fails, it writes nothing and exits with a message.
- To look at the template, open http://localhost:5173/jewellery/?og=template&panel=0 while the dev server runs.
- `og-base.png` is about 790 KB, because its grain doesn't compress. It is only an input to the build; visitors never download it. Each preview image is about 30–60 KB.

Preview file names have no hash (`og/home.jpg`, `og/p-lakshmi-kasina-sara.jpg`), so a shared link keeps its image across deploys. Messages that were already sent keep the preview they were sent with.

## Preview

Preview parameters work only in `npm run dev`; the production build ignores them. Add them to any page, for example http://localhost:5173/jewellery/?motion=reduce. The DEV pill at the bottom left lists the content warnings and any ignored parameter, links every kind of page, switches the motion, sets the date, and clears the stored bag and saved pieces.

| Parameter | Values | Effect |
|---|---|---|
| `motion` | `reduce` `full` | Force the calm (reduced-motion) or the full animations. |
| `today` | `YYYY-MM-DD` | Pretend today is that date, for the booking form's default and allowed dates. |
| `drawer` | `open` | Open the bag drawer on load. |
| `lamp` | `sweep` | Make the hero lamp sweep by itself on a laptop, as it does on touch screens. |
| `og` | `template` | Show only the link-preview template at 1200×630, which `npm run og-base` captures. |
| `panel` | `0` | Hide the DEV pill, for screenshots. |

The pages' own parameters (`items`, `type`, `style`, `stone`, `price`, `occasion` and `sort`) work in every build.

## Base path

GitHub Pages serves this repository as a project site under `/jewellery/`. The base path is set once, in `configs/site.json`, next to `siteUrl`. The Vite config, the router, the build's page writer, `npm run og-base` and the local server all read it from there.

If you rename the repository, or publish it from another GitHub account, change `base` and `siteUrl` together:

```json
{
  "base": "/shop/",
  "siteUrl": "https://<github-user>.github.io/shop/"
}
```

The build fails when `siteUrl`'s path doesn't equal `base`. Also change `homepage` in `package.json`; it is informational, and no tool reads it. For a user site (a repository named `<user>.github.io`) or a custom domain, set `base` to `/`.

## Custom domain

The DNS values below come from GitHub's guide, [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

1. In the repository, open **Settings > Pages**, type the domain under **Custom domain**, and click **Save**. Do this before changing DNS, so nobody else can claim the domain on GitHub. Verifying the domain in your account's Pages settings protects it further.
2. At the DNS provider:
   - for an apex domain such as `example.in`, add four `A` records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153` (GitHub's guide also lists `AAAA` records for IPv6);
   - for `www.example.in`, add a `CNAME` record pointing to `<github-user>.github.io`, without the repository name.

   DNS changes can take up to 24 hours.
3. In `configs/site.json`, set `base` to `/` and `siteUrl` to `https://example.in/`. Update `homepage` in `package.json` too.
4. Add `public/CNAME` holding the domain on one line (`example.in`). The build copies it into `dist/`. GitHub ignores this file when Pages deploys from Actions, as this repository does, so the domain in **Settings > Pages** is the one that counts. The file records the domain in the repository and is used if Pages ever publishes from a branch.
5. Commit and push. Once the deploy has finished and DNS has updated, tick **Enforce HTTPS** in **Settings > Pages**.
6. At launch, set `seo.indexable` to `true`. On a custom domain, `robots.txt` sits at the root of the host, where crawlers read it, and it then lists `sitemap.xml`.

## Local server

`local_server/server.cjs` is an Express server that serves the production build under the base path, the way GitHub Pages does.

- It listens on `127.0.0.1` only. The default port is 3000; set `PORT` to an integer from 1 to 65535 to change it, for example `PORT=3001 npm run localServer`.
- `GET /jewellery/ping` returns a JSON health check.
- Every page has its own `index.html` in `dist/`, so every page answers with status 200, and a path without its trailing slash redirects to the one with it.
- Unknown paths under `/jewellery/` return `dist/404.html` with status 404, as GitHub Pages does. This is the one change from `special`'s server, which returns `index.html` with 200 for them.
- It rejects request paths that resolve outside `dist/` (403) and malformed paths (400). Error responses are generic and contain no stack traces, and there is no `x-powered-by` header.

## Caching

GitHub Pages sends `Cache-Control: max-age=600` with every file, and the repository can't change that. Browsers reuse a file for 10 minutes, then check whether it has changed.

- Scripts, styles and fonts carry a hash of their contents in the file name (`assets/main-<hash>.js`), so a new deploy never mixes old and new code.
- Page files, photos and preview images keep their names across deploys, so shared links and previews stay the same.
- React and React Router sit in the `vendor` chunk (60 KB gzip), and Framer Motion in the `motion` chunk (33 KB gzip). Their names change only when those packages change.
- A content edit renames more than the content chunk. The build compiles `content/` into the `catalog` chunk, and the entry chunk (`main`) imports it, so the entry's name changes too, along with every page and shared chunk that imports the entry. Measured on this build, changing one word in one piece renamed 41 of the 46 JavaScript files. Only `vendor`, `motion` and three small modules that don't import the entry kept their names, and so did the CSS. After a content edit, returning visitors download the app's own code again (the entry is 34 KB gzip and the catalog 9.5 KB), but never React or Framer Motion.
- If someone has the site open while a deploy replaces the files, their next page may ask for a file that no longer exists. The app then reloads once, which picks up the new files.

## Privacy and security

- The bag stores its piece codes, the occasion and the three dates in `localStorage` (`jw.bag.v1`), the hearts store piece codes (`jw.saved.v1`), and the tab keeps its scroll positions in `sessionStorage`. The name, area and note exist only in the open form and are never stored. Share links carry piece codes only.
- The booking link is the one place where personal details go into a URL. WhatsApp's click-to-chat link must hold the message in its `?text=` parameter, so the `wa.me` link carries the customer's name, area and note. The site builds the link only when Send is pressed, from checked input, and opens it directly with `rel="noopener noreferrer"` under the page's `no-referrer` policy, so no `Referer` header passes it on. The link is never logged, never stored and never shown on the page. On a laptop the `wa.me` address still lands in the browser's history, which no website can prevent. Copy message keeps the text out of any URL.
- The booking form, `?items=` links, filter parameters and stored data accept only allowed values, and invalid input shows a message instead of being quietly changed. Names are 1–60 characters of letters (in any script), spaces and `. ' -`; the area is up to 60 characters and the note up to 300. The function date runs from today to 12 months ahead. Collect is on or before the function date and return on or after it, each at most 7 days away. A share link takes at most 20 codes in the `H012` format.
- Fonts and photos are served from the site itself, and there is no analytics, tracking or outside script. The only outside links go to WhatsApp, Instagram and the studio's map, and each one opens with `rel="noopener noreferrer"`.
- Every built page has a Content Security Policy meta tag (`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; …`) and `<meta name="referrer" content="no-referrer">`. The dev server has no CSP, because Vite's hot reload needs an inline script.
- React renders content as text, and the build writes content into each page's HTML through one escaping helper. ESLint rejects `dangerouslySetInnerHTML`, `innerHTML`, and any `target` attribute outside the two external-link helpers.
- `npm run photos` removes EXIF data, so the photos hold no camera details or GPS positions.
- The placeholders can't reach a real person: the WhatsApp placeholder `910000000000` isn't a real number, and the Instagram placeholder is never linked.
- Dependencies are pinned to exact versions with a committed lockfile, and every deploy runs `npm audit --audit-level=high` first.

## Known limits

- Nothing stops another site from showing these pages in a frame. `frame-ancestors` doesn't work in a CSP meta tag, and GitHub Pages can't send response headers; blocking frames needs a host that sets headers.
- `robots.txt` has no effect yet. Crawlers read it only at the root of a host, and this site lives at `likithreddy07.github.io/jewellery/`. Until the move to a custom domain, the `noindex` tag on every page keeps the demo out of search results. The file never blocks crawling, so link-preview fetchers can always read the pages.
- WhatsApp's square preview can't be tested before the site is public; see step 7 of "First deployment".
- Bookings are requests. There are no payments and no availability calendar, and the business confirms each booking on WhatsApp.

## Project structure

```
jewellery/
├── .github/workflows/deploy.yaml   # build and deploy to GitHub Pages
├── configs/
│   ├── eslint.config.js
│   ├── plugins/                    # the build plugin: content checks, page HTML, link previews
│   ├── site.json                   # base path and site URL
│   ├── tsconfig.app.json           # type-checks src/
│   ├── tsconfig.node.json          # type-checks vite.config.ts and plugins/
│   └── vite.config.ts
├── content/                        # everything customers read (docs/CONTENT_GUIDE.md)
│   ├── brand/                      # og-base.png and og-base.json, written by npm run og-base
│   ├── collections/
│   ├── looks/
│   ├── occasions/
│   ├── pieces/
│   └── site.json
├── docs/CONTENT_GUIDE.md
├── local_server/server.cjs
├── public/                         # copied as-is into dist/: favicon.svg and photos/
├── scripts/                        # photos.mjs and og-base.mjs
├── src/
│   ├── components/
│   ├── config/                     # content types, field rules, the content check, page meta
│   ├── dev/                        # DEV pill, preview parameters, link-preview template
│   ├── lib/                        # prices, dates, filters, the booking message, UI copy
│   ├── pages/
│   ├── state/                      # bag, saved pieces and overlays
│   ├── styles/                     # Tailwind entry and font faces
│   ├── App.tsx
│   └── main.tsx
├── CREDITS.md                      # source and licence of every photo
├── index.html
├── postcss.config.js
├── tailwind.config.js
└── tsconfig.json                   # references the two configs/tsconfig.*.json projects
```

`postcss.config.js` and `tailwind.config.js` stay in the project root, because PostCSS and Tailwind look for them there. `.agents/` (working notes) and `photos-inbox/` (original photos) are in `.gitignore` and never reach GitHub.

## Deployment

`.github/workflows/deploy.yaml` runs on every push to `main`. It is the same workflow as `special`'s.

1. The `build` job checks out the code and sets up Node from `.nvmrc`. It runs `npm audit --audit-level=high`, `npm ci` and `npm run build`, then uploads `dist/` as the Pages artifact. This job can only read the repository.
2. The `deploy` job publishes the artifact to the `github-pages` environment with `actions/configure-pages` and `actions/deploy-pages`.

`npm run build` checks the content, so a broken content file stops the workflow before anything is published, and the live site stays as it was. The run's log in the **Actions** tab shows the same list of errors as a local build.

The audit step stops the deploy when a dependency has a high or critical advisory. Run `npm audit` locally to see the advisory. Update the package within its major version, then commit the new `package-lock.json`.

### First deployment

1. Create a GitHub repository named `jewellery`. GitHub Pages needs a public repository unless your plan includes Pages for private repositories.
2. If the account isn't `likithreddy07`, change `siteUrl` in `configs/site.json` first (see "Base path"), and commit.
3. Push `main`:

   ```bash
   git remote add origin https://github.com/<github-user>/jewellery.git
   git push -u origin main
   ```

4. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
5. The push starts the workflow; follow it in the **Actions** tab. If that first run failed because Pages was not enabled yet, re-run it from the **Actions** tab now that the source is set.
6. When the run finishes, the site is at `https://<github-user>.github.io/jewellery/`.
7. Send yourself one piece link on WhatsApp, for example `https://<github-user>.github.io/jewellery/piece/lakshmi-kasina-sara/`. Check that the preview shows the photo, the piece's name and the wordmark. WhatsApp shows some previews as a wide card and some as a square thumbnail, and both should look right.
