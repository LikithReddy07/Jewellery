import type { IsoDate } from "../config/content.types";
import { addDays, daysBetween, localIsoDate } from "./dates";

// Today's date for the bag and the booking rules (design 6.2): the visitor's local date, shifted by
// the DEV `today` preview param when it is set. Production never sets the shift.

let shiftDays = 0;

export function today(): IsoDate {
  const real = localIsoDate(new Date());
  return shiftDays === 0 ? real : addDays(real, shiftDays);
}

/** DEV only (?today=YYYY-MM-DD, already validated by src/dev/preview.ts): pretend today is `date`. */
export function setPreviewToday(date: IsoDate): void {
  shiftDays = daysBetween(localIsoDate(new Date()), date);
}
