# Content guide

How to change what the site shows: collections, pieces, occasions, looks and photos. None of it needs code changes. The brand, contact, booking and home page settings are in `content/site.json`, and the README's "Personalize" section lists every field.

## The files

Every entry is one JSON file:

| Folder | One file per | File name |
|---|---|---|
| `content/collections/` | collection | its slug, like `temple-kemp.json` |
| `content/occasions/` | occasion | its slug, like `half-saree.json` |
| `content/looks/` | look | its slug, like `half-saree-kemp-gold.json` |
| `content/pieces/` | piece | its code in lowercase: `h012.json` holds `H012` |
| `public/photos/<folder>/` | photo | written by `npm run photos` |

`content/brand/` holds the link-preview base, which `npm run og-base` writes. Don't edit it by hand.

The quickest way to start an entry is to copy an existing file in the same folder, rename it and change the values.

## Checking your work

- `npm run dev` shows the site at http://localhost:5173/jewellery/ and reloads when you save a file. A mistake shows as an overlay that names the file, the field and the fix. Fix it, save, and the page comes back.
- `npm run build` runs the same checks and stops on any error. The deploy runs it too, so a mistake never reaches the live site: the deploy stops, the site stays as it was, and the **Actions** tab on GitHub shows the error.

You can also edit a file on github.com (the pencil icon) and commit it to `main`. The deploy then checks it the same way. Photos need `npm run photos` on a computer first.

Errors (✖) look like this, with the file, the field and the problem:

```
✖ content/pieces/h012.json › deposit: "deposit" (₹1,000) can't be less than the rent (₹1,499).
```

Warnings (⚠) never stop the build. They point at placeholders, demo entries, heavy photos or missing resized copies, collections and occasions with no pieces, an out-of-date link-preview base, and text that no longer matches the settings.

## Rules for every file

- The file must be valid JSON: double quotes around text and field names, commas between items, and no comma after the last one. The error gives the line and column.
- Only the fields listed in this guide are allowed. A misspelt field name is an error that lists the allowed names.
- Text can't start or end with a space, and can't hold line breaks or hidden characters. Limits count characters.
- A **slug** is 2–60 characters of a–z, 0–9 and single hyphens, like `temple-kemp`. It becomes the page's address (`/collections/temple-kemp/`), so changing it later breaks links people have shared: the old address shows the "page not found" page.
- `order` (optional, 0–999) sets the position in lists, lowest first. Entries without it count as 500, and entries with the same order go by name.
- `demo` (optional) marks demo entries. The build counts the entries with `"demo": true` in a warning; remove the field once an entry is real.

## Words we use

The site is written in English. Where a local word fits better, it is the Kannada word, written in plain English letters with no accents, and spelled the same way everywhere. Keep to the spellings below when you add an entry. Words marked ⚑ are less certain: check them with family or a jeweller before launch.

| English | Kannada word | Meaning | Where it's used |
|---|---|---|---|
| Wedding | Muhurtha · Maduve · Dhaare | the auspicious moment · the wedding · the rite where water is poured as the bride is given away | the Wedding day's local line; "muhurtha" in copy and in the look "Muhurtha in temple gold" |
| Engagement | Nischitartha | engagement | the Engagement local line |
| Reception | Aarathakshathe ⚑ | the reception where guests bless the couple | the Reception local line |
| Mehendi and haldi | Madarangi · Arishina shastra | henna · the turmeric ritual | the Mehendi & haldi local line |
| Half-saree | Langa davani | the half-saree outfit, and the function | the Half-saree local line and look |
| Baby shower | Seemantha | the ceremony for a first pregnancy | the occasion's name, address and booking phrase |
| Baby shower | Bayake ⚑ | the rite that meets a first pregnancy's cravings | the Seemantha local line |
| Dance debut | Rangapravesha | a dancer's first full performance on stage | the local line, address and booking phrase of "Dance debut & recitals"; the collection "Dance & Rangapravesha"; the look "Rangapravesha, head to toe" |
| Festival | Habba | festival | the Festivals local line |
| Festivals | Varamahalakshmi, Gowri, Deepavali | festivals celebrated in Karnataka | the Festivals local line |
| Long necklace | haara | necklace | the "Long haara" filter, Ruby Pendant Pearl Haara, set contents |
| Coin necklace | Kasina sara | necklace of gold coins | the "Kasina sara" filter, Lakshmi Kasina Sara, a review |
| Lakshmi coin necklace | Lakshmi sara | necklace of Lakshmi coins | the local line of Lakshmi Kasina Sara |
| Mango necklace | Mavinakayi sara | necklace with raw-mango motifs | the local line and description of Mango Necklace, long |
| Waist belt | Daabu | gold waist belt | the "Daabu" filter, Lakshmi Daabu, set contents |
| Waist belt | Odyana ⚑ | gold waist belt | the local line of Lakshmi Daabu |
| Armlet | Vanki | curved armlet for the upper arm | the "Vanki" filter, Engraved Vanki |
| Armlet | Tholu bandhi | band worn on the upper arm | the local line of Engraved Vanki |
| Thick bangle | Kadaga | thick bangle | the "Bangles & kadagas" filter, Ruby Kemp Kadagas |
| Anklet | Gejje | anklet with small bells | the local line of Temple Anklets |
| Bell earring | Jhumki | earring with a bell-shaped drop | names, the "Jhumkis & earrings" filter, copy |
| Choker | Addike ⚑ | crescent-shaped necklace worn close to the neck | the local line of Ruby Kemp Choker |
| Nose ring | Nattu | nose ornament | the local line of Jadau Nose Ring |
| Forehead pendant | Baitale bottu ⚑ | ornament worn on the hair parting | the local line of Kemp Forehead Pendant |
| Braid ornament | Jadae bille ⚑ | gold discs worn down the braid | the local line of Braid Ornament with Tassel |
| Braid tassel | Kutchu ⚑ | tassel at the end of the braid | the local line of Braid Ornament with Tassel |
| Bun ornament | Raagate ⚑ | round gold ornament on the plait or bun | the contents of Temple Dance Set |
| Silk | reshme | silk | the description of Lakshmi Kasina Sara; the Coin & Mango story says "Mysuru silk" |
| Dance step | adavu | a step in Bharatanatyam | the Rangapravesha blurb, Temple Dance Set |
| Mother | amma | mother | a description and a review |
| Naming ceremony | Namakarana | the ceremony that names a baby | the example in "Add an occasion" |

Kemp, the name for the red and green stones in temple jewellery, stays as it is; "kempu" is Kannada for red. Mehendi, Haldi and Sangeet stay as the event names Bengaluru weddings use, and kundan, jadau, sherwani, kurta and pooja stay too. Don't use Telugu, Tamil or Malayalam words (such as muhurtham, haram, vaddanam or arangetram), or Hindi names where an English or Kannada word does the job (such as maang tikka, nath, kada or payal).

Alt text uses plain English for jewellery ("a gold waist belt", not "a daabu"), so screen readers say it clearly.

## Photos

### How to shoot

- A dark velvet cloth or an ivory board as the background.
- Soft window light.
- Portrait, 4:5.
- Three shots per piece: the whole piece, a close-up, and the piece worn.
- The same angle every time, with the phone on a stand.

Leave some room around the piece. The site crops photos to 4:5, and most frames have an arched top that cuts into the top corners.

### Photo specs

- Portrait 4:5, at least 1200×1500 pixels. A photo in another shape is cropped, and the 4:5 part must still be at least 1200×1500.
- JPEG, PNG or WebP. HEIC, the iPhone default, isn't supported: export the photo as JPEG, or set the camera to "Most Compatible".
- File names use lowercase letters, digits and hyphens: `ruby-kemp-choker-1.jpg`. Number the shots of one piece `-1`, `-2`, `-3`. A name can't end in `-240w`, `-480w` or `-800w`, which the resized copies use.

### Adding photos

1. Put the photo in `photos-inbox/<folder>/`, usually the collection's slug: `photos-inbox/temple-kemp/ruby-kemp-choker-1.jpg`. `photos-inbox/` is in `.gitignore`, so the originals never reach GitHub.
2. Run `npm run photos`. It crops each photo to 4:5 around its busiest, most colourful part, removes the EXIF data (camera details and GPS position), and writes four WebP files: `public/photos/temple-kemp/ruby-kemp-choker-1.webp` (1200×1500) and copies 800, 480 and 240 pixels wide, which phones and small cards download instead. It prints each file's size and quality.
3. Use the main file in content: `"src": "photos/temple-kemp/ruby-kemp-choker-1.webp"`.

Running it again skips photos that are already done. `npm run photos -- --force` redoes them all.

### Fixing a crop

If the automatic crop cuts off the wrong part, add a hint to `photos-inbox/crops.json` and run `npm run photos` again:

```json
{
  "temple-kemp/ruby-kemp-choker-1": { "position": "top" },
  "kundan-jadau/jadau-rani-haar-set-1": { "extract": { "left": 752, "top": 1520, "width": 1384, "height": 1730 } }
}
```

Each key is `<folder>/<name>` without the extension.

- `position` is `attention` (the default), `entropy`, `centre`, `top` or `bottom`.
- `extract` cuts out a rectangle first, in pixels of the original photo the right way up. Make it 4:5 and at least 1200×1500: a smaller rectangle is refused, and one in another shape is cropped again from its centre.

### Alt text and credits

Every photo in content is `{ "src", "alt", "credit" }`:

- `src` is the main file under `public/`, starting with `photos/` and ending in `.webp`.
- `alt` (8–160 characters) describes the photo for people who can't see it, like "Kemp choker with ruby drops on black velvet". Screen readers read it out, and the link previews use it.
- `credit` (optional, up to 120 characters) shows under the piece's photos. Use it for stock photos (`Photo: {name} on Unsplash`), and leave it out for your own.

Add a row to `CREDITS.md` for every photo that isn't your own.

### What the build checks

Each photo must exist under `public/photos/`, be WebP, be 4:5, and be 800–1600 pixels wide. The build warns when a resized copy is missing, when a main file is over 220 KB, and when all the photos together pass 6.5 MB (keep them around 6 MB).

### Placeholder art

Until a piece has a real photo, `npm run photos -- --placeholders` draws a placeholder card for every photo that content names but `public/photos/` doesn't have yet: an arch, the piece's outline in gold and its stone colours, on black. It never overwrites a file. Write alt text that says it is an illustration, add a `CREDITS.md` row marked "Original placeholder art, this repository", and replace it with a photo before launch.

## Add a collection

1. Choose a slug, like `bridal-kundan`, and create `content/collections/bridal-kundan.json`:

   ```json
   {
     "slug": "bridal-kundan",
     "name": "Bridal Kundan",
     "story": "Kundan sets with uncut stones and enamel backs, for the sangeet and the reception.",
     "cover": {
       "src": "photos/bridal-kundan/kundan-long-necklace-1.webp",
       "alt": "Kundan long necklace with green drops on ivory silk"
     },
     "accent": "emerald",
     "order": 70,
     "featured": true
   }
   ```

2. Add the cover photo: put `kundan-long-necklace-1.jpg` in `photos-inbox/bridal-kundan/` and run `npm run photos`. A cover can also be one of the collection's piece photos.
3. Add at least one piece with `"collection": "bridal-kundan"` (next section). Until then the build warns that the collection is empty.
4. Run `npm run dev` and look.

The collection then shows up everywhere by itself: the Collections menu, the phone menu and the footer; `/collections/`; its own page, `/collections/bridal-kundan/`, with filters built from its pieces; the home runway, when it is featured; the sitemap; and its own link preview.

| Field | Rule |
|---|---|
| `slug` | The file name without `.json`. Different from every other collection. |
| `name` | 2–40 characters. |
| `story` | 20–160 characters: one line about the collection, shown on its page and cards. |
| `cover` | A photo. It also makes the collection's link preview. |
| `accent` | The colour of the glow behind its cover: `ruby`, `emerald`, `pearl`, `gold`, `rani` or `peacock`. |
| `order` | Optional, 0–999. The position in the menus, on `/collections/` and in the runway. |
| `featured` | Optional, `true` or `false`. See "What featured does". |
| `demo` | Optional. |

## Add a piece

1. Give the piece a code: one or two capital letters and three digits, like `H012` or `NT001`. Customers and WhatsApp messages refer to pieces by code, so never reuse one. The demo uses the first letters for the type (`H` for haaras, `E` for earrings, `S` for sets), but any letters work.
2. Add 1–6 photos (see "Photos").
3. Create `content/pieces/<code in lowercase>.json`. For `H020`, that is `content/pieces/h020.json`:

   ```json
   {
     "code": "H020",
     "slug": "kundan-long-necklace",
     "name": "Kundan Long Necklace",
     "localNames": ["Haara"],
     "collection": "bridal-kundan",
     "type": "long-haara",
     "styles": ["kundan-jadau"],
     "occasions": ["sangeet", "reception"],
     "stones": ["emerald", "white"],
     "photos": [
       {
         "src": "photos/bridal-kundan/kundan-long-necklace-1.webp",
         "alt": "Kundan long necklace with green drops on ivory silk"
       }
     ],
     "rent": 1799,
     "extraDayRent": 299,
     "deposit": 5000,
     "description": "Three rows of uncut kundan with emerald drops, long enough to sit over a silk blouse. Light for its size.",
     "badges": ["new"],
     "pairsWith": ["E004"],
     "available": true,
     "addedOn": "2026-12-15"
   }
   ```

4. Run `npm run dev` and open `/piece/kundan-long-necklace/`.

The piece appears on its collection's page, on the pages of its occasions and of any occasion that pulls it in, among the home picker's picks for those occasions (the picker shows the first pieces in order), in the filters, under "More from" and "Complete the look" on related pieces, in the sitemap, and with its own link preview.

| Field | Rule |
|---|---|
| `code` | Different from every other piece. The file name is the code in lowercase. |
| `slug` | Different from every other piece. The page is `/piece/<slug>/`. |
| `name` | 2–60 characters. |
| `localNames` | Optional. Up to 4 names of 2–40 characters, such as Kannada names in English letters ("Daabu"), shown under the name. Use the spellings in "Words we use" below. |
| `collection` | An existing collection's slug. |
| `type` | One value from the type list below. |
| `styles` | 1–3 values from the style list below. |
| `occasions` | Optional. Up to 10 occasion slugs. The piece shows on those occasions' pages, with the occasions listed first under "Suits". |
| `stones` | Optional. Up to 5 values from the stone list below. Leave it out, or use `[]`, for plain gold. |
| `photos` | 1–6 photos. The first is the main photo and makes the link preview. |
| `rent` | Whole rupees for the rental period (`booking.rentalDays`, 3 days now), above 0. |
| `extraDayRent` | Whole rupees for each extra day, from 1 up to the rent. |
| `deposit` | The refundable deposit, at least the rent. |
| `includes` | Optional. Up to 12 items of 2–80 characters, listed as "What's included". A `full-set` must list at least 2. |
| `description` | 20–400 characters, one paragraph. |
| `badges` | Optional. Up to 2 of `new` (New), `bridal-favourite` (Bridal favourite), `dance-ready` (Dance-ready) and `featherlight` (Featherlight). |
| `pairsWith` | Optional. Up to 6 codes of other pieces, shown first under "Complete the look". |
| `available` | `true`, or `false` while the piece is out (see "Booked out" below). |
| `addedOn` | Optional. The date the piece arrived, `YYYY-MM-DD`, not in the future. The "Newest" sort appears on a page once 2 of its pieces have a date. |
| `order` | Optional, 0–999. The position in the "Featured" sort, which pages open with. |
| `demo` | Optional. |

**Types** (what customers see in the filters):

| `type` | Label | `type` | Label |
|---|---|---|---|
| `full-set` | Full set | `daabu` | Daabu |
| `long-haara` | Long haara | `vanki` | Vanki |
| `necklace` | Necklace & choker | `bangles` | Bangles & kadagas |
| `kasina-sara` | Kasina sara | `nose-ring` | Nose ring |
| `mango-necklace` | Mango necklace | `braid-ornament` | Braid ornament |
| `earrings` | Jhumkis & earrings | `anklets` | Anklets |
| `forehead-pendant` | Forehead pendant | `groom-necklace` | Groom's necklace |

**Styles**: `temple` (Temple), `kemp` (Kemp), `antique` (Antique), `engraved` (Engraved), `pearl-cluster` (Pearl cluster), `kundan-jadau` (Kundan & jadau), `ad-cz` (AD & CZ), `victorian` (Victorian).

**Stones**: `ruby` (Ruby), `emerald` (Emerald), `pearl` (Pearl), `white` (White stones), `multi` (Multicolour).

The price filter groups rents as Under ₹500, ₹500–999, ₹1,000–2,499 and ₹2,500+. The bag adds `extraDayRent` for every day beyond the rental period, so a 4-day booking of this necklace is ₹1,799 + ₹299.

### Booked out

Set `"available": false` while a piece is out for repair or for a long booking. It stays on the site with a "Booked out" badge and moves after the available pieces in the grids. Its card's add button is disabled, and its page offers "Ask about this piece", a WhatsApp chat about it, instead of Add to bag. A bag that already holds it shows "Booked out" on that line, leaves it out of the totals, and can't be sent until it is removed.

### Removing a piece

Delete its file and its photos, then run `npm run build`. The build lists every look and `pairsWith` that still names the code, so you can remove those too. The piece's old page address shows "page not found". Visitors who had it in their bag see "1 piece from your last visit is no longer in the catalogue.", and share links that hold it say the piece isn't available any more.

## Add an occasion

1. Create `content/occasions/naming-ceremony.json`:

   ```json
   {
     "slug": "naming-ceremony",
     "name": "Naming ceremony",
     "localName": "Namakarana",
     "blurb": "The baby's first function, with amma in a silk saree. Light pieces she can wear while holding the little one.",
     "image": {
       "src": "photos/occasions/naming-ceremony-1.webp",
       "alt": "Gold coin necklace and jhumkis laid beside a silver baby cradle"
     },
     "bookingPhrase": "my baby's naming ceremony",
     "theme": "haldi",
     "pulls": { "types": ["kasina-sara", "earrings"], "styles": ["temple"] },
     "order": 75
   }
   ```

2. Add the image (here `photos-inbox/occasions/naming-ceremony-1.jpg`, then `npm run photos`), or reuse a piece's photo.
3. Run `npm run dev`. The occasion appears on `/occasions/`, on its own page `/occasions/naming-ceremony/`, in the home picker, in the booking form's occasion list, in the "Suits" line of its pieces, in the sitemap, and with its own link preview.

A piece shows on an occasion's page in two ways:

- the piece lists the occasion in its `occasions`, or
- the occasion's `pulls` match the piece. Each list in `pulls` that is present must match: the piece's `type` is in `types`, one of its `styles` is in `styles`, and one of its `stones` is in `stones`. The example pulls in temple-style kasina saras and earrings.

| Field | Rule |
|---|---|
| `slug` | The file name without `.json`. Different from every other occasion. |
| `name` | 2–40 characters. |
| `localName` | Optional, up to 80 characters: the local names, separated by ` · `. |
| `blurb` | 20–200 characters, on the occasion's band and page. |
| `image` | A photo for its band, its page, its card in the home picker and its link preview. |
| `bookingPhrase` | 3–40 characters starting with a lowercase letter. It finishes the WhatsApp message's first line: "Hi Kanaka! I'd like to book these for my baby's naming ceremony." |
| `theme` | The occasion's colours on its band, its page and in the home picker (below). |
| `pulls` | Optional. `{ "types", "styles", "stones" }`, each a list of the values above, with at least one value in all. |
| `order` | Optional, 0–999. The position on `/occasions/`, in the picker and in the booking form. |
| `featured` | Optional, `true` or `false`. See "What featured does". |
| `demo` | Optional. |

**Themes:**

| `theme` | Colours |
|---|---|
| `kumkum` | deep maroon, with gold |
| `rani` | deep magenta, with pink |
| `haldi` | turmeric brown, with yellow |
| `peacock` | deep teal, with aqua |
| `mehendi` | deep leaf green, with pale green |
| `night` | warm black, with pale gold |
| `lotus` | deep rose, with peach |

## Add a look

A look is a set of pieces chosen to go together for one occasion, which customers can add to the bag in one go.

1. Create `content/looks/sangeet-kundan.json`:

   ```json
   {
     "slug": "sangeet-kundan",
     "name": "Sangeet in kundan",
     "occasion": "sangeet",
     "pieces": ["H020", "T005", "NT001"],
     "setRent": 2199,
     "story": "The long necklace with a kundan pendant and a jadau nose ring, light enough to dance in all night.",
     "order": 50
   }
   ```

2. Run `npm run dev`. The look appears on `/looks/`, on its own page `/looks/sangeet-kundan/`, on its occasion's page and in the home picker for that occasion, under "Complete the look" on its pieces' pages, in the sitemap, and with its own link preview. The home page shows the first four looks.

| Field | Rule |
|---|---|
| `slug` | The file name without `.json`. Different from every other look. |
| `name` | 2–60 characters. |
| `occasion` | An existing occasion's slug. |
| `pieces` | 2–12 piece codes, each once. |
| `setRent` | Optional. The rent for the whole set, in whole rupees, below the pieces' total (₹2,447 in the example). |
| `cover` | Optional photo. Without it, the first piece's first photo is used. |
| `story` | 20–200 characters. |
| `order` | Optional, 0–999. See "The order of looks". |
| `demo` | Optional. |

Every look shows one of these offers, worked out from its pieces:

- with a `setRent` and every piece available: "₹2,199 for the set", with the saving;
- without a `setRent`: the pieces' total, "₹2,447 for 3 pieces";
- with some pieces booked out: "2 of 3 pieces free right now", and the add button adds only the free ones;
- with every piece booked out: "Booked out right now. Ask us for the next free date.", and the add button is disabled.

The set price applies in the bag only when the bag holds every piece of the look and all of them are available. When a bag is one piece short of a set, the bag suggests adding it.

### The order of looks

For looks, `order` decides more than the position in a list.

- `/looks/` and the home page set looks in groups of four: a large card, two stacked cards, then a wide one. The look with the lowest order gets the large card, and the home page shows the first four. Occasion pages and the home picker list an occasion's looks in the same order.
- It decides which set price wins. When two looks share a piece and a bag holds every piece of both, the look with the lower order gets its set price. The other look's set price doesn't apply, because the shared piece is already used. In the demo, H012 is in both "Muhurtha in temple gold" (order 10) and "Half-saree in kemp and gold" (order 20), so a bag with every piece of both gets the muhurtha set price only. The bag's "add one more piece" suggestion checks looks in the same order.
- On a piece page, "Complete the look" starts with the piece's `pairsWith`, then the other pieces of its looks, in look order.

## What featured does

`featured` means something different for collections and for occasions.

For collections, it picks the home runway, the row of collections that moves sideways as you scroll on a laptop. The runway shows the featured collections in `order`, up to 8, then an "All {n} collections" card. When no collection is featured, it shows the first 8. With more than 8 featured, the build warns and names the ones left out.

For occasions, it picks where the home picker ("What's the function?") opens: on the first featured occasion, in `order`, unless the visitor has already chosen an occasion in their bag. Only one counts. With more than one featured, the build warns and uses the first; with none, the picker opens on the first occasion.

## Writing a headline that fits

`home.headline` in `content/site.json` is three lines, like `["Gold,", "for every", "function."]`. The hero sets each line in large display letters that never wrap, so each line must fit the narrowest hero, on a 1024-pixel-wide laptop. The build adds up the font's letter widths for each line, in em (1em is the letter size), and allows 4.12em. Each line also has a limit of 12 characters, spaces and punctuation included.

| Line | Width | |
|---|---|---|
| `Gold,` | 2.36em | fits |
| `for every` | 4.10em | fits, only just |
| `function.` | 3.92em | fits |
| `Rent the` | 3.75em | fits |
| `look, not` | 3.85em | fits |
| `in gold.` | 3.29em | fits |
| `Your day,` | 4.33em | too wide |
| `Rent gold,` | 4.55em | too wide |
| `Muhurtha` | 4.39em | too wide |
| `the function` | 5.36em | too wide |
| `WEAR GOLD` | 5.91em | too wide |

A line that is too wide stops the build:

```
✖ content/site.json › home.headline[1]: "home.headline[1]" ("the function") is 5.36em wide; the laptop hero fits 4.12em. Shorten it or move a word to another line.
```

Capitals and the letters m and w are wide in this face, so an all-capitals headline rarely fits. Letters outside English (accented letters, Kannada or Devanagari) count as wide as a capital A, so the check errs on the safe side.

## Rental days and extra days

Every rent covers `booking.rentalDays` days (3 now). The booking form starts with collect the day before the function and return the day after, and counts both ends: collect Friday, function Saturday, return Sunday is 3 days. Days beyond the rental period cost each piece's `extraDayRent`.

With `rentalDays` at 2, that default booking already runs a day over, so every booking would include an extra day. The build warns about it: "The default collect/return window is 3 days, so every booking will include 1 extra day." A higher number is fine: with 4, a 3-day booking still pays for 4 days ("Rent (4-day minimum)") and can be stretched a day at no extra cost.

## Changing the name, tagline or city

The link-preview images show `brand.name` (or `brand.shortName`), `brand.tagline` and `service.city`. After changing any of them, run `npm run og-base` while `npm run dev` is running, then `npm run build`. The build warns until you do, for example:

```
⚠ content/brand/og-base.png: content/brand/og-base.png was captured for "Kanaka", but brand.name is now "Sri Lakshmi". Run npm run og-base.
```

Also re-run it after changing `service.delivery`, which the image mentions; the build can't warn about that one. The README's "Link previews" section has the details.

The name must also fit the header. A long name stops the build:

```
✖ content/site.json › brand.name: "brand.name" ("Swarna Alankara") is 14.70em wide; the phone header fits 11.5em. Add a shorter "brand.shortName" (1–16 characters) for the header and link previews.
```

Add `"shortName": "Swarna"` to `brand` and keep the full name in `brand.name`, which page titles and WhatsApp messages keep using.

## If the display font changes

The headline and name checks use the display face's letter widths, stored in `src/config/display-metrics.ts`. They were measured from `@fontsource-variable/bodoni-moda` 5.3.1. If that package's version changes, or the face is replaced, measure them again. The command needs Python 3 and installs fontTools (with Brotli, to read WOFF2 files) in a throwaway environment. Run it from the repository root:

```bash
python3 -m venv /tmp/fonttools-env
/tmp/fonttools-env/bin/pip install fonttools==4.61.1 brotli==1.2.0
/tmp/fonttools-env/bin/python - <<'EOF'
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

font = TTFont("node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-normal.woff2")
face = instantiateVariableFont(font, {"wght": 500, "opsz": 96})
units = face["head"].unitsPerEm
cmap, hmtx = face.getBestCmap(), face["hmtx"]
chars = [chr(c) for c in range(0x20, 0x7F)] + list("‘’“”–—…·")
print(", ".join(f"{json.dumps(ch, ensure_ascii=False)}: {round(hmtx[cmap[ord(ch)]][0] / units, 3):g}" for ch in chars))
EOF
```

It prints one line of `"letter": width` pairs, for the printable ASCII characters and the curly quotes, dashes, ellipsis and middle dot. Replace the entries between the braces of `DISPLAY_ADVANCE` with that line, update the version in the comment above it, and run `npm run build`. A wider face can make the current headline or name fail; the messages say which line. For a different face, point the script at its file, and set the axis values to the weight the hero headline uses (and drop `opsz` if the face has no optical sizes).
