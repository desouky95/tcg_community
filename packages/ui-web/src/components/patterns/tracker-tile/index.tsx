"use client";

import { memo, useRef, type MouseEvent, type PointerEvent } from "react";
import { Minus } from "lucide-react";
import { cn } from "../../../lib/cn";

const LONG_PRESS_MS = 450;

export type TrackerTileProps = {
  /** Printed card or sticker number. */
  number: string;
  name?: string;
  /** Copies held: owned + duplicates. */
  count: number;
  onIncrement: () => void;
  onDecrement: () => void;
  /** Accessible name, including the count and the tap / long-press hint. */
  label: string;
  /** Accessible name of the remove-one control screen-reader users reach after the tile. */
  decrementLabel: string;
  className?: string;
};

/**
 * Square count button for quick collection tracking.
 * Tap or Enter/Space adds one copy; long-press, Backspace, Delete or "-" removes one.
 * A visually hidden remove button follows each held tile, because long-press is impractical with a screen reader.
 * Memoized: pass stable handlers so a tap re-renders only the tile whose count changed.
 */
/** Fires `onLongPress` after a held primary press; `swallowClick` tells the click that follows it to do nothing. */
function useLongPress(onLongPress: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fired = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  return {
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        if (event.button !== 0) return;
        fired.current = false;
        cancel();
        timer.current = setTimeout(() => {
          fired.current = true;
          onLongPress();
        }, LONG_PRESS_MS);
      },
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      onContextMenu: (event: MouseEvent) => event.preventDefault(),
    },
    // The pointer-up after a long press still fires click; keyboard clicks (detail 0) are never swallowed.
    swallowClick: (event: MouseEvent) => {
      const swallow = fired.current && event.detail !== 0;
      fired.current = false;
      return swallow;
    },
  };
}

const DECREMENT_KEYS = ["Backspace", "Delete", "-"];

export const TrackerTile = memo(function TrackerTile({
  number,
  name,
  count,
  onIncrement,
  onDecrement,
  label,
  decrementLabel,
  className,
}: TrackerTileProps) {
  const decrement = () => {
    if (count === 0) return;
    navigator.vibrate?.(15);
    onDecrement();
  };
  const longPress = useLongPress(decrement);

  return (
    <div className={cn("relative min-w-0", className)}>
      <button
        type="button"
        aria-label={label}
        data-state={count > 1 ? "spare" : count === 1 ? "owned" : "missing"}
        {...longPress.handlers}
        onClick={(event) => {
          if (!longPress.swallowClick(event)) onIncrement();
        }}
        onKeyDown={(event) => {
          if (!DECREMENT_KEYS.includes(event.key)) return;
          event.preventDefault();
          decrement();
        }}
        className={cn(
          "focus-ring relative flex aspect-square w-full min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-md border p-1.5 text-center select-none [-webkit-touch-callout:none]",
          "motion-safe:transition-[transform,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-[0.94]",
          count === 0 && "border-dashed border-wax-line bg-transparent text-wax-muted hover:border-wax-ink/40 hover:text-wax-ink",
          count > 0 && "border-signature-lime-600/40 bg-signature-lime-500 text-ink-900 hover:bg-signature-lime-400",
        )}
      >
        <span className="font-display text-base leading-none font-bold tabular-nums sm:text-lg">
          <bdi>{number}</bdi>
        </span>
        {name && (
          <span className={cn("line-clamp-1 w-full text-[0.6875rem] leading-tight wrap-anywhere", count > 0 ? "text-ink-900/75" : "text-wax-muted")}>
            <bdi>{name}</bdi>
          </span>
        )}
        {count > 0 && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute end-1 top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[0.6875rem] font-bold tabular-nums",
              count > 1 ? "bg-primary-500 text-white" : "bg-ink-900/10 text-ink-900",
            )}
          >
            {count}
          </span>
        )}
      </button>
      {count > 0 && (
        // Out of the tab order (keyboard users have Delete); screen readers still reach it by swiping.
        <button
          type="button"
          tabIndex={-1}
          aria-label={decrementLabel}
          onClick={onDecrement}
          className="sr-only"
        >
          <Minus aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
