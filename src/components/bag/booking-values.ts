import type { Handover } from "../../lib/booking-validation";

/**
 * The booking form's own values (design 3.3): handover, area, name and note. They live in
 * component state only, never in a provider or in storage, so they can't be written to the device
 * (design 6.1, 11.2). The occasion and the three dates belong to the bag store instead, which
 * keeps them across visits. Kept apart from the form so the drawer shell can hold them in the
 * entry chunk without pulling in the form.
 */
export interface BookingValues {
  handover: Handover | null;
  area: string;
  name: string;
  note: string;
}

export const EMPTY_BOOKING_VALUES: BookingValues = { handover: null, area: "", name: "", note: "" };
