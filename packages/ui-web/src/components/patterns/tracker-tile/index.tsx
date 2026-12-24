"use client";

import { memo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Minus } from "lucide-react";
import { cn } from "../../../lib/cn";

const LONG_PRESS_MS = 450;

export type TrackerTileProps = {
  /** Printed card or sticker number. */
  number: string;
  name?: string;
  /** Short variant marker such as "Foil" or "Metal", shown in the top-start corner. */
  tag?: string;
  /**
   * Card art URL. Any value other than `undefined` makes a portrait (3:4) art tile; pass `null` for a card
   * without art in a grid that shows art, so every tile keeps the same shape. Omit it for square number tiles.
   */
  image?: string | null;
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

const artTileClass = (count: number, hasImage: boolean) =>
  cn(
    "focus-ring relative flex aspect-[3/4] w-full min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 overflow-hidden rounded-md px-1.5 text-center select-none [-webkit-touch-callout:none]",
    "motion-safe:transition-[transform,box-shadow,border-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-[0.96]",
    count === 0
      ? cn("border border-dashed border-wax-line text-wax-muted hover:border-wax-ink/40 hover:text-wax-ink", hasImage ? "bg-wax-input" : "bg-transparent")
      : hasImage
        ? "border-2 border-signature-lime-500 bg-wax-input text-wax-ink hover:border-signature-lime-400"
        : // Held without art: the same lime fill as a held number tile, since a lime border alone is faint on light surfaces.
          "border-2 border-signature-lime-600/40 bg-signature-lime-500 text-foreground hover:bg-signature-lime-400",
  );

/** Art tile body: the image (faded until held) with the number on a chip, so the number stays the anchor. */
function ArtFace({ number, name, image, held }: { number: string; name?: string; image: string | null; held: boolean }) {
  // A broken or expired URL falls back to the number face instead of the browser's broken-image icon.
  const [failed, setFailed] = useState<string | null>(null);
  if (!image || failed === image) return <NumberFace number={number} name={name} held={held && !image} />;
  return (
    <>
      <img
        src={image}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailed(image)}
        className={cn(
          "pointer-events-none absolute inset-0 size-full object-contain motion-safe:transition-[filter,opacity] motion-safe:duration-200",
          !held && "opacity-45 grayscale",
        )}
      />
      <span
        className={cn(
          "absolute start-1 bottom-1 max-w-[calc(100%-0.5rem)] truncate rounded-sm px-1.5 font-display text-xs leading-5 font-bold tabular-nums",
          held ? "bg-signature-lime-500 text-foreground" : "bg-ink-900/80 text-white",
        )}
      >
        <bdi>{number}</bdi>
      </span>
    </>
  );
}

/** Art face when `image` is set (or null in an art grid), else the square number face. */
function TileFace({ number, name, image, held }: { number: string; name?: string; image?: string | null; held: boolean }) {
  return image === undefined ? <NumberFace number={number} name={name} held={held} /> : <ArtFace number={number} name={name} image={image} held={held} />;
}

function NumberFace({ number, name, held }: { number: string; name?: string; held: boolean }) {
  return (
    <>
      <span className="font-display text-base leading-none font-bold tabular-nums sm:text-lg">
        <bdi>{number}</bdi>
      </span>
      {name && (
        <span className={cn("line-clamp-1 w-full text-[0.6875rem] leading-tight wrap-anywhere", held ? "text-foreground/75" : "text-wax-muted")}>
          <bdi>{name}</bdi>
        </span>
      )}
    </>
  );
}

const tileClass = (count: number) =>
  cn(
    "focus-ring relative flex aspect-square w-full min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-md border p-1.5 text-center select-none [-webkit-touch-callout:none]",
    "motion-safe:transition-[transform,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:active:scale-[0.94]",
    count === 0
      ? "border-dashed border-wax-line bg-transparent text-wax-muted hover:border-wax-ink/40 hover:text-wax-ink"
      : "border-signature-lime-600/40 bg-signature-lime-500 text-foreground hover:bg-signature-lime-400",
  );

function TileTag({ tag, held, art }: { tag: string; held: boolean; art: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute start-1 top-1 max-w-[55%] truncate rounded-sm px-1 text-[0.5625rem] leading-4 font-bold tracking-wide uppercase",
        art ? "bg-ink-900/80 text-white" : held ? "bg-ink-900/10 text-foreground" : "bg-wax-input text-wax-muted",
      )}
    >
      <bdi>{tag}</bdi>
    </span>
  );
}

function CountBadge({ count, art }: { count: number; art: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute end-1 top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[0.6875rem] font-bold tabular-nums",
        // Over art the badge needs a solid fill to stay readable.
        count > 1 ? "bg-primary-500 text-white" : art ? "bg-signature-lime-500 text-foreground" : "bg-ink-900/10 text-foreground",
      )}
    >
      {count}
    </span>
  );
}

export const TrackerTile = memo(function TrackerTile({
  number,
  name,
  tag,
  image,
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
  const art = image !== undefined;

  return (
    <div className={cn("relative min-w-0", className)}>
      <button
        type="button"
        aria-label={label}
        title={art ? name : undefined}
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
        className={art ? artTileClass(count, !!image) : tileClass(count)}
      >
        <TileFace number={number} name={name} image={image} held={count > 0} />
        {tag && <TileTag tag={tag} held={count > 0} art={art} />}
        {count > 0 && <CountBadge count={count} art={art} />}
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
