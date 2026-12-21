import type { FormEvent, ReactNode } from "react";
import { catalog, site } from "../../config/catalog";
import { latestFunctionDate, type BookingField, type Handover } from "../../lib/booking-validation";
import { today } from "../../lib/clock";
import { copy, fill, plural } from "../../lib/copy";
import { cx } from "../../lib/cx";
import { addDays, daysBetween, formatShort, isIsoDate, laterOf } from "../../lib/dates";
import { useBag } from "../../state/bag-context";
import { OTHER_OCCASION } from "../../state/bag-store";
import { Chip } from "../ui/Chip";
import { IconChevronDown, IconWarning } from "../ui/icons";
import { functionBlockId, type BookingFormApi } from "./use-booking-form";

// The booking form (design 1.10 Bag drawer, 6.4): four numbered blocks with Bodoni numerals,
// 01 Your function, 02 Collect and return, 03 Delivery, 04 About you. The occasion and the dates
// are the bag's (stored); handover, area, name and note are the form's own (memory only).
// - Inputs are 52px, ivory on the sandal panel, with the label above, the hint below and the error
//   under its field, tied in through aria-describedby and aria-invalid. No maxLength: the browser
//   would cut a paste silently, so the counter and the errors say what is wrong instead.
// - The date inputs carry min and max from the same rules (iOS ignores them; validation doesn't).
// - noValidate: the rules in booking-validation.ts decide, so the browser never blocks a submit
//   with its own bubbles. Send is a submit button of this form even where it sits elsewhere (the
//   drawer footer, the phone action bar), through its `form` attribute.

interface FieldProps {
  form: BookingFormApi;
  field: BookingField;
  label: string;
  hint?: string;
  optional?: boolean;
  /** Extra content under the hint (the area chips). */
  after?: ReactNode;
  children: (props: { id: string; "aria-invalid": true | undefined; "aria-describedby": string | undefined }) => ReactNode;
}

function Field({ form, field, label, hint, optional = false, after, children }: FieldProps) {
  const id = form.id(field);
  const error = form.visible(field);
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="field-optional"> · {copy.bag.form.optional}</span>}
      </label>
      <div className="field-control">{children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}</div>
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {after}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="field-error">
      <IconWarning size={18} className="mt-px shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function Block({ n, id, title, children }: { n: number; id: string; title: string; children: ReactNode }) {
  return (
    <div id={id} role="group" aria-labelledby={`${id}-title`} tabIndex={-1} className="form-block">
      <div className="form-block-head">
        <span aria-hidden="true" className="numeral-outline form-numeral">
          {String(n).padStart(2, "0")}
        </span>
        <h3 id={`${id}-title`} className="t-heading text-ink">
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

interface BookingFormProps {
  form: BookingFormApi;
  onSubmit(e: FormEvent<HTMLFormElement>): void;
  className?: string;
}

export function BookingForm({ form, onSubmit, className }: BookingFormProps) {
  const bag = useBag();
  const { state } = bag;
  const now = today();
  const fn = state.functionDate;
  const fnSet = isIsoDate(fn);
  const { values } = form;
  const date = (value: string) => (isIsoDate(value) ? value : null);
  const span = isIsoDate(state.collectDate) && isIsoDate(state.returnDate) && state.returnDate >= state.collectDate
    ? daysBetween(state.collectDate, state.returnDate) + 1
    : null;
  const choose = (h: Handover) => form.set("handover", h);

  return (
    <form id={form.formId} noValidate onSubmit={onSubmit} className={cx("booking-form", className)}>
      {form.summary.length > 0 && (
        <div role="alert" className="error-summary">
          <p className="error-summary-title">
            <IconWarning size={20} className="shrink-0" />
            {plural(form.summary.length, ...copy.bag.errorsTitle)}
          </p>
          <ul className="error-summary-list">
            {form.summary.map(([field, message]) => (
              <li key={field}>
                <a
                  href={`#${form.id(field)}`}
                  onClick={(e) => {
                    // No hash navigation: it would add a history entry under the drawer's own.
                    e.preventDefault();
                    form.focusField(field);
                  }}
                >
                  {message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Block n={1} id={functionBlockId(form.prefix)} title={copy.bag.sections[0]}>
        <Field form={form} field="occasion" label={copy.bag.form.occasion}>
          {(props) => (
            <>
              <select
                {...props}
                ref={form.register("occasion")}
                className="field-input field-select"
                value={state.occasion ?? ""}
                onChange={(e) => bag.setOccasion(e.target.value === "" ? null : e.target.value)}
                onBlur={(e) => form.blur("occasion", e.target.value)}
              >
                <option value="" disabled>
                  {copy.bag.form.occasionPlaceholder}
                </option>
                {catalog.occasions.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name}
                  </option>
                ))}
                <option value={OTHER_OCCASION}>{copy.bag.form.other}</option>
              </select>
              <IconChevronDown size={20} className="field-chevron" />
            </>
          )}
        </Field>
        <Field form={form} field="functionDate" label={copy.bag.form.functionDate}>
          {(props) => (
            <input
              {...props}
              ref={form.register("functionDate")}
              type="date"
              className="field-input field-date"
              min={now}
              max={latestFunctionDate(now)}
              value={fn ?? ""}
              onChange={(e) => bag.setFunctionDate(date(e.target.value))}
              onBlur={(e) => form.blur("functionDate", e.target.value)}
            />
          )}
        </Field>
      </Block>

      <Block n={2} id={`${form.prefix}-block-dates`} title={copy.bag.sections[1]}>
        <div className="field-row">
          <Field form={form} field="collectDate" label={copy.bag.form.collect}>
            {(props) => (
              <input
                {...props}
                ref={form.register("collectDate")}
                type="date"
                className="field-input field-date"
                min={fnSet ? laterOf(now, addDays(fn, -7)) : now}
                max={fnSet ? fn : undefined}
                value={state.collectDate ?? ""}
                onChange={(e) => bag.setCollectDate(date(e.target.value))}
                onBlur={(e) => form.blur("collectDate", e.target.value)}
              />
            )}
          </Field>
          <Field form={form} field="returnDate" label={copy.bag.form.return}>
            {(props) => (
              <input
                {...props}
                ref={form.register("returnDate")}
                type="date"
                className="field-input field-date"
                min={fnSet ? fn : now}
                max={fnSet ? addDays(fn, 7) : undefined}
                value={state.returnDate ?? ""}
                onChange={(e) => bag.setReturnDate(date(e.target.value))}
                onBlur={(e) => form.blur("returnDate", e.target.value)}
              />
            )}
          </Field>
        </div>
        {span !== null && state.collectDate && state.returnDate && (
          <p className="field-hint mt-s3">
            {fill(plural(span, ...copy.bag.form.period), {
              from: formatShort(state.collectDate, fn),
              to: formatShort(state.returnDate, fn),
            })}
          </p>
        )}
      </Block>

      <Block n={3} id={`${form.prefix}-block-delivery`} title={copy.bag.sections[2]}>
        {form.options.length > 1 ? (
          <fieldset className="field" aria-describedby={form.visible("handover") ? `${form.id("handover")}-error` : undefined}>
            <legend className="field-label">{copy.bag.form.handover}</legend>
            <div className="choice-row">
              {form.options.map((h, i) => (
                <label key={h} className="choice">
                  <input
                    ref={i === 0 ? form.register("handover") : undefined}
                    id={i === 0 ? form.id("handover") : undefined}
                    type="radio"
                    name={`${form.prefix}-handover`}
                    value={h}
                    checked={form.handover === h}
                    aria-invalid={form.visible("handover") ? true : undefined}
                    onChange={() => choose(h)}
                  />
                  <span>{h === "delivery" ? copy.bag.form.delivery : copy.bag.form.pickup}</span>
                </label>
              ))}
            </div>
            {form.visible("handover") && <FieldError id={`${form.id("handover")}-error`}>{form.visible("handover")}</FieldError>}
          </fieldset>
        ) : (
          <p className="field-static">
            {form.handover === "delivery" ? fill(copy.bag.form.deliveryOnly, { city: site.service.city }) : copy.bag.form.pickupOnly}
          </p>
        )}

        {form.handover === "delivery" && (
          <Field
            form={form}
            field="area"
            label={copy.bag.form.area}
            hint={fill(copy.bag.form.areaHint, { city: site.service.city })}
            after={
              <ul className="area-chips" aria-label={copy.bag.form.areas}>
                {site.service.areas.map((area) => (
                  <li key={area}>
                    <Chip selected={values.area.trim() === area} onClick={() => form.set("area", area)}>
                      {area}
                    </Chip>
                  </li>
                ))}
              </ul>
            }
          >
            {(props) => (
              <input
                {...props}
                ref={form.register("area")}
                type="text"
                className="field-input"
                autoComplete="address-level3"
                value={values.area}
                onChange={(e) => form.set("area", e.target.value)}
                onBlur={(e) => form.blur("area", e.target.value)}
              />
            )}
          </Field>
        )}
      </Block>

      <Block n={4} id={`${form.prefix}-block-you`} title={copy.bag.sections[3]}>
        <Field form={form} field="name" label={copy.bag.form.name}>
          {(props) => (
            <input
              {...props}
              ref={form.register("name")}
              type="text"
              className="field-input"
              autoComplete="given-name"
              autoCapitalize="words"
              spellCheck={false}
              value={values.name}
              onChange={(e) => form.set("name", e.target.value)}
              onBlur={(e) => form.blur("name", e.target.value)}
            />
          )}
        </Field>
        <NoteField form={form} />
      </Block>
    </form>
  );
}

function NoteField({ form }: { form: BookingFormApi }) {
  const n = [...form.values.note.trim()].length;
  return (
    <Field form={form} field="note" label={copy.bag.form.note} optional hint={copy.bag.form.noteHint}>
      {(props) => (
        <>
          <textarea
            {...props}
            ref={form.register("note")}
            rows={3}
            className="field-input field-textarea"
            value={form.values.note}
            onChange={(e) => form.set("note", e.target.value)}
            onBlur={(e) => form.blur("note", e.target.value)}
          />
          {/* The hint already says the limit, so the live count is for the eye only. */}
          <span aria-hidden="true" className="field-count" data-over={n > 300 || undefined}>
            {fill(copy.bag.form.noteCount, { n })}
          </span>
        </>
      )}
    </Field>
  );
}
