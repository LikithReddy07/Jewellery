import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { catalog, site } from "../../config/catalog";
import { today } from "../../lib/clock";
import {
  BOOKING_FIELDS,
  bookingContext,
  handoverOptions,
  validateBooking,
  type BookingErrors,
  type BookingField,
  type BookingRequest,
  type Handover,
} from "../../lib/booking-validation";
import { useCalmMotion } from "../../lib/motion";
import { useBag } from "../../state/bag-context";
import type { BookingValues } from "./booking-values";

// The booking form's behaviour (design 6.4), shared by the drawer and the bag page. Validation
// runs on every render, but an error shows only after the first submit attempt, or once its field
// has lost focus with something in it, and it updates live after that. A blocked submit shows the
// summary and moves focus to the first invalid field.

export interface BookingFormApi {
  /** Element ids start with it: "drawer" or "page". */
  prefix: string;
  formId: string;
  values: BookingValues;
  set<K extends keyof BookingValues>(key: K, value: BookingValues[K]): void;
  /** The chosen handover, or the only option when service offers one. */
  handover: Handover | null;
  options: Handover[];
  errors: BookingErrors;
  /** The error to show under a field right now. */
  visible(field: BookingField): string | undefined;
  /** The summary's lines, in form order, after a blocked submit. */
  summary: Array<[BookingField, string]>;
  submitted: boolean;
  id(field: BookingField): string;
  register(field: BookingField): (el: HTMLElement | null) => void;
  /** A field lost focus; with a value in it, its error shows from now on. */
  blur(field: BookingField, value: string | null): void;
  /** Validates for Send and Copy message: the request, or null after showing the errors. */
  attempt(): BookingRequest | null;
  focusField(field: BookingField): void;
}

/** The id of the "01 Your function" block, where "Book on WhatsApp" opens the drawer (design 6.9). */
export const functionBlockId = (prefix: string): string => `${prefix}-block-function`;

export function useBookingForm(prefix: string, values: BookingValues, setValues: Dispatch<SetStateAction<BookingValues>>): BookingFormApi {
  const bag = useBag();
  const calm = useCalmMotion();
  const [touched, setTouched] = useState<ReadonlySet<BookingField>>(() => new Set());
  const [submitted, setSubmitted] = useState(false);
  const fields = useRef(new Map<BookingField, HTMLElement>());
  const registers = useRef(new Map<BookingField, (el: HTMLElement | null) => void>());

  const options = handoverOptions(site.service);
  const handover = values.handover ?? (options.length === 1 ? options[0] : null);
  const { state } = bag;
  const result = validateBooking(
    {
      items: state.items,
      occasion: state.occasion,
      functionDate: state.functionDate,
      collectDate: state.collectDate,
      returnDate: state.returnDate,
      handover,
      area: values.area,
      name: values.name,
      note: values.note,
    },
    bookingContext(catalog, today()),
  );
  const errors: BookingErrors = result.ok ? {} : result.errors;

  const set = useCallback(
    <K extends keyof BookingValues>(key: K, value: BookingValues[K]) => setValues((prev) => (prev[key] === value ? prev : { ...prev, [key]: value })),
    [setValues],
  );

  const focusField = useCallback(
    (field: BookingField) => {
      const el = fields.current.get(field);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
      el.focus({ preventScroll: true });
    },
    [calm],
  );

  const register = (field: BookingField) => {
    let fn = registers.current.get(field);
    if (!fn) {
      fn = (el: HTMLElement | null) => {
        if (el) fields.current.set(field, el);
        else fields.current.delete(field);
      };
      registers.current.set(field, fn);
    }
    return fn;
  };

  return {
    prefix,
    formId: `${prefix}-booking`,
    values,
    set,
    handover,
    options,
    errors,
    visible: (field) => (submitted || touched.has(field) ? errors[field] : undefined),
    summary: submitted ? BOOKING_FIELDS.flatMap((field): Array<[BookingField, string]> => (errors[field] ? [[field, errors[field]]] : [])) : [],
    submitted,
    id: (field) => `${prefix}-${field}`,
    register,
    blur: (field, value) => {
      if (value === null || value.trim() === "" || touched.has(field)) return;
      setTouched((prev) => new Set(prev).add(field));
    },
    attempt: () => {
      setSubmitted(true);
      if (result.ok) return result.request;
      const first = BOOKING_FIELDS.find((field) => errors[field] !== undefined);
      if (first) focusField(first);
      return null;
    },
    focusField,
  };
}
