// UI microcopy (design 1.9), one typed constant so wording stays consistent. Marketing copy that
// the business edits lives in content/site.json instead. Pure: meta.ts and the build use it too.
//
// Counted strings are [one, other] pairs for plural(), so no string ever says "piece(s)". `{n}` in
// either form is the count; other {placeholders} are filled with fill().

/** plural(1, "1 piece", "{n} pieces") → "1 piece"; plural(0, …) → "0 pieces". */
export const plural = (n: number, one: string, other: string): string => (n === 1 ? one : other).replace(/\{n\}/g, String(n));
// .replace with a global regex, not .replaceAll: tsconfig.app.json keeps special's "lib": ["ES2020", …]

/** Fills {name} placeholders. Unknown names are left as they are, so a missing value is visible, never silent. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{([a-zA-Z]+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}

export const copy = {
  /** Visit appears only when studio.enabled. */
  nav: {
    home: "Home",
    occasions: "Occasions",
    collections: "Collections",
    looks: "Looks",
    howItWorks: "How it works",
    faq: "FAQ",
    visit: "Visit",
    saved: "Saved",
    bag: "Bag",
  },
  hero: {
    primary: "Find your function",
    secondary: "Browse collections",
    /** The promises strip's accessible name (the four lines are content). */
    promises: "With every rental",
  },
  occasions: {
    title: "What's the function?",
    sub: "Pick one and we'll pull the pieces that suit it.",
    seeAll: ["See the piece for {occasion}", "See all {n} for {occasion}"],
    picksLive: ["1 pick for {occasion}", "{n} picks for {occasion}"],
    /** The kicker over the picks heading; the occasion's name follows it in display type. */
    picksFor: "Picks for",
    /** The laptop carousel's buttons. */
    prev: "Previous occasions",
    next: "Next occasions",
    /** The WhatsApp tile in a spare picks cell (review finding 9). */
    askLabel: "On WhatsApp",
    askTitle: "Ask us for {occasion}",
    askBody: "We'll pull more pieces for you.",
  },
  meter: {
    title: "What would this cost in real gold?",
    sub: "Drag to the weight of the look you want.",
    gold: "In 22K gold at ₹{rate}/g",
    rent: ["Rented for 1 day", "Rented for {n} days"],
    bracket: "about 1/{ratio} of the gold",
    footnote: "22K at ₹{rate}/g, set by {brand} on {date}. Not a live rate.",
    /** The slider's label and its grams readout. */
    slider: "Weight of the look",
    grams: "{n} g",
    /** The slider's aria-valuetext (design 7.2 moment 3): the result, without a noisy live region. */
    valueText: "{g} grams: ₹{gold} in 22K gold, ₹{rent} to rent",
    lanes: { rent: "Rent", gold: "Gold" },
  },
  runway: {
    /** n counts every collection, the same n as runway.all, not only the featured ones shown (review finding 18). */
    title: ["One collection, one showcase", "{n} collections, one showcase"],
    all: ["See the collection", "All {n} collections"],
    /** The phone and tablet snap row. */
    region: "Collections",
    position: "{i} / {n}",
    prev: "Previous collection",
    next: "Next collection",
  },
  looks: {
    title: "Complete looks",
    sub: "Every piece chosen to sit together. Book the set in one go.",
    all: "All looks",
    /** The kicker on a look tile in the home picks (review finding 9). */
    tileLabel: "Complete look",
  },
  look: {
    setPrice: "₹{setRent} for the set",
    oneByOne: "₹{total} if booked one by one",
    noSet: ["₹{total} for 1 piece", "₹{total} for {n} pieces"],
    /** {count} is the look's piece count; {total} always means rupees (review finding 18). A look has at least 2 pieces. */
    partial: "{free} of {count} pieces free right now",
    allOut: "Booked out right now. Ask us for the next free date.",
    addAll: "Add the whole look",
    addFree: ["Add the free piece", "Add the {n} free pieces"],
    /** The saving on a set price: emerald text on ivory and sandal, an emerald pill with ivory text on dark grounds (review finding 7). */
    saving: "Save ₹{saving}",
    /** The heading over a look's pieces on its page. */
    inThisLook: "In this look",
  },
  /** Any bare piece count: occasion cards, look cards, the collection header. */
  pieces: { count: ["1 piece", "{n} pieces"] },
  timeline: {
    title: "How renting works",
    steps: [
      { title: "Pick your pieces", body: "Add what you love to your bag. Save the maybes with a heart." },
      { title: "Send it on WhatsApp", body: "Your bag writes the message: pieces, dates and where it should go." },
      { title: "Block your dates", body: "Pay a {advance}% advance by UPI and the pieces are yours for those days." },
      { title: "Collect the day before", body: "Pick it up from us, or we bring it to your door." },
      { title: "Return the day after", body: "We check it, clean it and refund your deposit the same day." },
    ],
    /** The home timeline's link to /how-it-works/. */
    link: "Deposits, returns and the fine print",
  },
  reviews: {
    title: "Said after the function",
    label: "Sample reviews · placeholder",
    prev: "Previous review",
    next: "Next review",
    position: "Review {i} of {n}",
    /** The phone and tablet snap row. */
    region: "Reviews",
  },
  /** The home FAQ teaser (design 1.10 Home §8). */
  faqTeaser: { title: "Good to know", all: "All questions" },
  /** The cursor ring's label over piece, collection and look cards (design 7.2 moment 8). */
  cursor: { view: "View" },
  finalCta: {
    title: "Function coming up?",
    body: "Tell us the date and the saree colour. We'll suggest the rest.",
    whatsapp: "Chat on WhatsApp",
    bag: "Open your bag",
  },
  collections: { count: ["1 collection", "{n} collections"] },
  collection: {
    /** When minRent is null (no pieces yet), use pieces.count instead. */
    stats: ["1 piece · from ₹{min}", "{n} pieces · from ₹{min}"],
    empty: "New pieces are on their way.",
    /** After the stats in the collection header: "6 pieces · from ₹349 · 3-day rental". */
    rental: "{n}-day rental",
  },
  piece: {
    add: "Add to bag",
    inBag: "In your bag · Open",
    ask: "Ask about this piece",
    book: "Book on WhatsApp",
    bookedOut: "Booked out for now. Ask us when it's free.",
    /** The ruby badge on a booked-out card. */
    bookedOutBadge: "Booked out",
    /** The occasion chips on a piece page. */
    suits: "Suits",
    completeLook: "Complete the look",
    more: "More from {collection}",
    rentLine: ["₹{rent} for 1 day", "₹{rent} for {n} days"],
    /** The suffix after a card price. */
    perDays: ["/ 1 day", "/ {n} days"],
    extraLine: "+₹{extra} for each extra day",
    depositLine: "Refundable deposit ₹{deposit}",
    /** A piece card's add button. */
    addNamed: "Add {name} to bag",
    /** A piece card's add button once the piece is in the bag. */
    inBagNamed: "{name} is in your bag · Open",
    /** The sticky booking bar's primary below 480px; its accessible name stays piece.book (review finding 3). */
    bookShort: "Book",
    /** The booked-out bar's primary below 480px; its accessible name stays piece.ask (the same rule as finding 3). */
    askShort: "Ask",
    /** The sticky booking bar's price line and deposit line (design 7.2 moment 9). */
    barPrice: "₹{rent} · {days}",
    barDeposit: "Deposit ₹{deposit}",
    days: ["1 day", "{n} days"],
    stones: "Stones",
    includes: "What's included",
    /** The small row under the actions (design 1.10 Piece). */
    assurances: ["Cleaned and sealed", "Collect the day before", "Return the day after"],
  },
  /** The piece gallery, its thumbnails and the zoom gallery (design 1.10 Piece, 7.2 moment 5). */
  gallery: {
    label: "Photos of {name}",
    zoom: "Zoom",
    /** A phone or tablet slide: tapping it opens the zoom gallery. */
    zoomPhoto: "Zoom photo {i} of {n}",
    /** A laptop thumbnail. */
    showPhoto: "Show photo {i} of {n}",
    position: "{i} / {n}",
    close: "Close photos",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    prev: "Previous photo",
    next: "Next photo",
  },
  bag: {
    title: "Your bag",
    /** The drawer's title once the bag holds something. */
    titleCount: "Your bag ({n})",
    close: "Close bag",
    empty: { title: "Your bag is waiting", body: "Start with the function and we'll suggest the rest." },
    /** The four numbered form blocks (design 1.10 Bag drawer), numbered 01–04 in Bodoni. */
    sections: ["Your function", "Collect and return", "Delivery", "About you"],
    /** Review finding 23: the occasion and dates are stored too, and the name, area and note travel in the WhatsApp link. */
    privacy: "We save your pieces, function and dates on this device. Your name, area and note go only into the WhatsApp message and are never saved.",
    send: "Send booking request",
    /** The /bag/ action bar on narrow phones; the accessible name stays bag.send (label in name). */
    sendShort: "Send",
    copy: "Copy message",
    /** The 44px pills' visible labels (review finding 3); the accessible names stay bag.copy and bag.share. */
    copyShort: "Copy",
    share: "Share with family",
    shareShort: "Share",
    estimate: {
      title: "Estimate",
      /** The period baseRent pays for, always booking.rentalDays, never the span of the dates (design 6.3). */
      rent: ["Rent for 1 day", "Rent for {n} days"],
      rentMin: "Rent ({rentalDays}-day minimum)",
      extra: ["1 extra day", "{n} extra days"],
      set: "{look} set price",
      total: "Estimated rent",
      deposit: "Refundable deposit",
      advance: "Advance to block dates ({advancePercent}%)",
    },
    estimateNote: "Estimates. We confirm availability and the final amount on WhatsApp.",
    bookedOutLine: "Booked out",
    /** An item row's extra-day rent. */
    extraLine: ["+₹{extra} for 1 extra day", "+₹{extra} for {n} extra days"],
    /**
     * Review finding 20: the hint names what adding the piece really does to the estimated rent,
     * never "save" while the total rises. {delta} is the change in rupees, without its sign.
     */
    lookHint: {
      more: "Add {piece} for ₹{delta} more and get the {look} set price.",
      less: "Add {piece} and pay ₹{delta} less with the {look} set price.",
      same: "Add {piece} at no extra cost with the {look} set price.",
    },
    /** The hint's button; its accessible name is piece.addNamed. */
    hintAdd: "Add",
    /** The line in place of the hint once a look's set price applies (design 6.10). */
    setApplied: "You have the whole {look} look, so its set price applies.",
    /** The drawer footer and the laptop panel footer. */
    totals: "Estimated rent ₹{rent} · Deposit ₹{deposit}",
    openPage: "Open the bag page",
    /** The items list's heading, for screen readers. */
    itemsTitle: "Pieces in your bag",
    full: "Your bag holds up to 20 pieces. Send this booking first, or remove a piece.",
    errorsTitle: ["Check 1 thing before sending:", "Check {n} things before sending:"],
    count: ["1 piece in your bag", "{n} pieces in your bag"],
    /** The Bag button's accessible name. */
    buttonName: ["Bag, 1 piece", "Bag, {n} pieces"],
    /** A remove button's accessible name. */
    remove: "Remove {name}",
    /** The booking form (design 6.4). */
    form: {
      title: "Booking details",
      occasion: "Function",
      occasionPlaceholder: "Choose the function",
      other: "Something else",
      functionDate: "Function date",
      collect: "Collect",
      return: "Return",
      /** Under the collect and return dates once both are set. */
      period: ["1 day with us: {from} to {to}", "{n} days with us: {from} to {to}"],
      handover: "Delivery or pickup",
      delivery: "Home delivery",
      pickup: "Pickup",
      /** When service offers only one of the two, it shows as fixed text. */
      deliveryOnly: "Home delivery in {city}",
      pickupOnly: "Pickup in person",
      area: "Area",
      areaHint: "We deliver across {city}. Tap an area or type yours.",
      areas: "Areas we deliver to",
      name: "Your name",
      note: "Note",
      optional: "optional",
      noteHint: "The saree colour, the blouse, anything we should know. Up to 300 characters.",
      noteCount: "{n}/300",
    },
    /** Validation messages (design 6.4), one per rule. */
    errors: {
      itemsEmpty: "Add at least one piece to your bag.",
      itemsBookedOut: "Remove booked-out pieces before sending.",
      occasion: "Choose the function.",
      functionDate: "Choose your function date.",
      functionPast: "Pick a date from today onwards.",
      functionAhead: "We take bookings up to 12 months ahead. Pick a date on or before {max}.",
      collect: "Choose a collect date.",
      collectPast: "The collect date can't be in the past.",
      collectAfter: "Collect on or before the function date.",
      collectEarly: "Collect at most 7 days before the function.",
      return: "Choose a return date.",
      returnBefore: "Return on or after the function date.",
      returnLate: "Return within 7 days of the function.",
      handover: "Choose delivery or pickup.",
      area: "Tell us the area for delivery.",
      areaLong: "Keep the area under 60 characters.",
      areaChars: "Use letters, numbers, spaces and , . ' ( ) & / # - only.",
      name: "Tell us your name.",
      nameLong: "Keep your name under 60 characters.",
      nameChars: "Use letters, spaces and . ' - only.",
      noteLong: "Keep the note under 300 characters ({n} now).",
      noteChars: "The note has a character we can't send. Remove it and try again.",
    },
  },
  /** The shared-picks panel on /bag/?items= (design 6.8). */
  shared: {
    kicker: "From a shared link",
    title: "Picked for you",
    addAll: "Add all to my bag",
    /** Review finding 19: counts malformed and unknown codes only; codes past the 20th get shared.limit alone. */
    notice: ["1 piece in this link isn't available any more.", "{n} pieces in this link aren't available any more."],
    limit: "Only the first 20 pieces in a link are shown.",
    tooLong: "This link is too long to open. Ask the sender to share it again.",
    none: "None of the pieces in this link are available any more.",
    dismiss: "Hide these picks",
    /** A row's state once the piece is in the visitor's bag. */
    inBag: "In your bag",
    allIn: "All of these are in your bag.",
    /** Nothing left to add, and some of the link's pieces are booked out. */
    freeIn: "Everything that's free is already in your bag.",
    /** Every piece in the link is booked out: the footer shows this and the ask instead of totals. Counted by booked-out pieces. */
    allOut: ["This piece is booked out right now.", "These pieces are booked out right now."],
    ask: ["Ask us when it's free", "Ask us when they're free"],
    /** The ask's WhatsApp message (design 6.6). {pieces} is askPiece for each booked-out piece, joined with ", ". */
    askMessage: ["Hi {brand}! I'd like to ask when {pieces} will be free again.", "Hi {brand}! I'd like to ask when these will be free again: {pieces}."],
    askPiece: "{name} ({code})",
  },
  /** The copy-message dialog (design 6.7), the last of the three copy attempts. */
  copyDialog: {
    title: "Copy the message",
    body: "Copy the message, then paste it in WhatsApp to {number}.",
    linkTitle: "Copy the link",
    linkBody: "Copy the link, then paste it in your family group.",
    field: "Message",
    linkField: "Link",
    selectAll: "Select all",
    close: "Close",
  },
  /** The Share with family fallback when the browser has no share sheet (design 6.8). */
  shareMenu: {
    title: "Share with family",
    whatsapp: "Send on WhatsApp",
    copyLink: "Copy link",
    close: "Close",
  },
  /** The polite live region in the shell (design 6.9). {count} is bag.count. */
  live: {
    added: "Added {name}. {count}.",
    addedMany: ["Added 1 piece. {count}.", "Added {n} pieces. {count}."],
    removed: "Removed {name}. {count}.",
    saved: "Saved {name}.",
  },
  saved: {
    empty: { title: "Nothing saved yet", body: "Tap the heart on any piece to keep it here for later." },
    full: "You can save up to 100 pieces. Remove one first.",
    /** The heart's accessible name; aria-pressed carries the state. */
    save: "Save {name}",
    /** The header and tab bar Saved link's accessible name. */
    buttonName: ["Saved, 1 piece", "Saved, {n} pieces"],
    addAll: "Add all to bag",
  },
  filters: {
    empty: { title: "Nothing matches all of these", body: "Try removing a filter or two." },
    clear: "Clear filters",
    showing: ["Showing 1 piece", "Showing {n} pieces"],
    show: ["Show 1 piece", "Show {n} pieces"],
    dropped: "Some filters in this link don't apply here, so we left them out.",
    /** The phone and tablet button and the sheet's title (design 1.10 Collection). */
    title: "Filter and sort",
    close: "Close filters",
    clearAll: "Clear all",
    /** An active chip's accessible name. */
    remove: "Remove {label}",
    sort: "Sort",
    facets: { type: "Type", style: "Style", stone: "Stone", price: "Price", occasion: "Occasion" },
    sorts: { featured: "Featured", "price-asc": "Price: low to high", "price-desc": "Price: high to low", newest: "Newest" },
  },
  notFound: {
    kicker: "404 · Page not found",
    title: "This one isn't in the showcase",
    body: "The link may be old, or the piece has gone back to the locker.",
  },
  routeError: {
    title: "This page didn't load",
    body: "Check your connection and try again.",
    retry: "Try again",
  },
  toasts: {
    added: "Added to your bag",
    saved: "Saved",
    unsaved: "Removed from saved",
    messageCopied: "Message copied",
    linkCopied: "Link copied",
    opening: "Opening WhatsApp… If nothing happens, copy the message instead.",
    addedMany: ["Added 1 piece", "Added {n} pieces"],
  },
  /** The header, menu sheet and tab bar (design 1.10 Shell, 10.2). */
  shell: {
    skip: "Skip to content",
    mainNav: "Main",
    tabsNav: "Tabs",
    menu: "Menu",
    closeMenu: "Close menu",
    /** The laptop disclosure for How it works, FAQ and Visit between 1024 and 1179px (review finding 6). */
    more: "More",
    chat: "Chat",
    chatOnWhatsApp: "Chat on WhatsApp",
    allCollections: "All collections",
    home: "{brand} home",
    breadcrumb: "Breadcrumb",
  },
  footer: {
    shop: "Shop",
    help: "Help",
    contact: "Contact",
    areas: "{city} · {areas}",
    /** Shown while contact.instagram is the placeholder, so the site never links to a stranger. */
    instagramSoon: "Instagram: coming soon",
    copyright: "© 2026 {brand}",
    credits: "Demo photos from Unsplash and Pexels. Credits are in the project repository.",
  },
  actions: {
    goHome: "Go home",
    shopByOccasion: "Shop by occasion",
    seeCollections: "See collections",
  },
  /** Page headings and links named in design 1.10. */
  pages: {
    collectionsSub: "Every piece is one-gram gold, cleaned and sealed, and rented by the function.",
    seeCollection: "See the collection",
    otherCollections: "Other collections",
    occasionsTitle: "Every function, a different look",
    looksFor: "Looks for {occasion}",
    piecesFor: "Pieces for {occasion}",
    faqTitle: "Questions",
    faqSub: "Deposits, delivery, cleaning and more.",
    faqAsk: "Ask us on WhatsApp",
    visitTitle: "Visit the studio",
    visitAddress: "Address",
    visitHours: "Hours",
    openInMaps: "Open in Maps",
    trialVisit: "Book a trial visit",
    depositsLink: "How deposits work",
    /** Over the How it works title: {n} is the number of steps (always more than 1), {days} booking.rentalDays. */
    howItWorksKicker: "{n} steps · {days}-day rental",
    howItWorksSub: "Your bag writes the WhatsApp message. We confirm the pieces and your dates in the chat.",
    policiesTitle: "The fine print",
    policiesSub: "Deposits, damage, late returns and the rest, in plain words.",
    /** The sticky index's accessible name. */
    policiesNav: "Policies",
  },
  /** From 768px. */
  demoNotice: "Demo catalogue · Photos, prices and policies are placeholders.",
  /** Below 768px, so the strip stays one line. */
  demoNoticeShort: "Demo catalogue · placeholders",
  storageNotice: [
    "1 piece from your last visit is no longer in the catalogue.",
    "{n} pieces from your last visit are no longer in the catalogue.",
  ],
} as const;
