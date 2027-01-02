"use client";

import { Star } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "../../../lib/cn";

const STARS = [1, 2, 3, 4, 5];
// The outline keeps stars readable where the gold fill is too light against the page.
const starStyle = (filled: boolean) => cn("stroke-brand-ink", filled ? "fill-wax-gold" : "fill-none opacity-50");

export type StarRatingProps = {
  /** 0 to 5; rounded to the nearest whole star. */
  value: number;
  /** Accessible text, such as "4.5 out of 5". */
  label: string;
  className?: string;
};

export function StarRating({ value, label, className }: StarRatingProps) {
  return (
    <span role="img" aria-label={label} className={cn("inline-flex gap-0.5", className)}>
      {STARS.map((star) => (
        <Star key={star} aria-hidden="true" className={cn("size-4", starStyle(star <= Math.round(value)))} />
      ))}
    </span>
  );
}

export type StarRatingInputProps = {
  name: string;
  label: string;
  /** Accessible name of each choice. */
  optionLabel?: (stars: number) => string;
  defaultValue?: number;
  error?: string;
  className?: string;
};

/** Native radio buttons drawn as stars, so arrow keys, required validation and form data work as usual. */
export function StarRatingInput({
  name,
  label,
  optionLabel = (stars) => `${stars} ${stars === 1 ? "star" : "stars"}`,
  defaultValue = 0,
  error,
  className,
}: StarRatingInputProps) {
  const [value, setValue] = useState(defaultValue);
  const errorId = useId();
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className={cn("m-0 border-0 p-0", className)}>
      <legend className="text-xs font-extrabold text-wax-ink">{label}</legend>
      <div className="-ms-2 flex">
        {STARS.map((star) => (
          <label
            key={star}
            className="relative grid size-11 cursor-pointer place-items-center rounded-sm has-focus-visible:outline-2 has-focus-visible:outline-wax-ink"
          >
            <input
              type="radio"
              name={name}
              value={star}
              required
              aria-label={optionLabel(star)}
              checked={value === star}
              onChange={() => setValue(star)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <Star aria-hidden="true" className={cn("size-7", starStyle(star <= value))} />
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} role="alert" className="m-0 text-xs text-danger-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
