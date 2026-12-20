// WhatsApp click-to-chat links (design 6.6). Pure. The number is contact.whatsapp, which the build
// validated as digits only, so it needs no encoding; the text is always percent-encoded. The
// booking and single-piece messages arrive with the bag and the piece page.

export function waUrl(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** The general enquiry: header, menu, footer, final CTA and 404. */
export function enquiryText(brand: string): string {
  return `Hi ${brand}! I have a function coming up and would like some help choosing jewellery.`;
}

/** The Visit page's "Book a trial visit". */
export function trialVisitText(brand: string): string {
  return `Hi ${brand}! I'd like to visit the studio to try some pieces.`;
}
