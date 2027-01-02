"use client";

import { ArrowLeft, Check, MapPin } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "../../../lib/cn";
import { IconButton } from "../../primitives/icon-button";
import { NativeLink } from "../native-link";
import type { LinkComponent } from "../types";

export type AuthShellProps = Omit<ComponentPropsWithoutRef<"main">, "title"> & {
  eyebrow: string;
  title: ReactNode;
  description: string;
  children: ReactNode;
  footer: ReactNode;
  asideTitle: string;
  asideDescription: string;
  asideItems: string[];
  Link?: LinkComponent;
  onBack?: () => void;
  backIcon?: ReactNode;
  backLabel?: string;
  quiet?: boolean;
};

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
  asideTitle,
  asideDescription,
  asideItems,
  Link = NativeLink,
  onBack,
  backIcon,
  backLabel = "Go back",
  quiet = false,
  className,
  ...props
}: AuthShellProps) {
  return (
    <main
      {...props}
      className={cn("min-h-dvh bg-background text-foreground", className)}
    >
      <div
        className={cn(
          "mx-auto grid min-h-dvh",
          quiet
            ? "lg:grid-cols-[minmax(18rem,0.55fr)_minmax(0,1fr)]"
            : "lg:grid-cols-[minmax(20rem,0.8fr)_minmax(0,1.2fr)]",
        )}
      >
        <aside
          className={cn(
            "relative hidden min-h-full flex-col justify-between gap-10 bg-primary-500 text-wax-paper lg:flex",
            quiet ? "p-10 xl:p-14" : "p-8 xl:p-16",
          )}
        >
          {!quiet && (
            <div
              className="pointer-events-none absolute inset-4 border border-primary-400"
              aria-hidden="true"
            />
          )}
          <div className="relative">
            <Link href="/" className="focus-ring inline-flex lg:[--ring:var(--color-wax-gold)]">
              <img
                src="/brand/next-pull-logo-white.svg"
                alt="Next Pull"
                className={quiet ? "h-auto w-32" : "h-auto w-40"}
              />
            </Link>
            <div className="mt-10 max-w-sm xl:mt-10">
              <h2
                className={cn(
                  "font-display",
                  quiet
                    ? "mb-4 text-4xl font-semibold leading-[1.1] tracking-[-0.02em] xl:text-5xl"
                    : "my-6 text-display font-bold leading-[1.05] xl:text-7xl",
                )}
              >
                Find your
                <br />
                <em className="text-wax-gold not-italic">next pull.</em>
              </h2>
              <p className="max-w-72 leading-relaxed text-primary-100">
                {asideDescription}
              </p>
            </div>
          </div>
          {quiet ? (
            <ul className="relative grid list-none gap-3">
              {asideItems.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm text-primary-100"
                >
                  <Check className="size-4 shrink-0 text-primary-200" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
          <div className="relative">
            <div className="grid gap-1.5 bg-primary-400 px-4 py-3.5">
              <strong className="font-display text-lg uppercase">
                {asideTitle}
              </strong>
              <span className="text-sm text-primary-100">
                Egypt-first collecting, trading, and discovery.
              </span>
            </div>
            <ul className="my-7 grid list-none gap-3">
              {asideItems.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm text-primary-100"
                >
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-400 text-primary-50">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2 border-t border-primary-300 pt-4 font-mono text-utility uppercase text-primary-200">
              <MapPin
                className="size-4 shrink-0"
                aria-hidden="true"
              />{" "}
              Cairo / Alexandria / everywhere
            </div>
          </div>
          )}
        </aside>
        <section
          className={cn(
            "flex min-h-dvh min-w-0 flex-col",
            quiet ? "px-[clamp(1.25rem,4vw,4rem)] py-4" : "p-4 sm:p-8 xl:px-20",
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <IconButton
              variant={quiet ? "ghost" : "outline"}
              type="button"
              onClick={() => {
                if (onBack) onBack();
                else window.history.back();
              }}
              aria-label={backLabel}
            >
              {backIcon ?? (
                <ArrowLeft
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                />
              )}
            </IconButton>
            <Link href="/" className="focus-ring inline-flex lg:hidden">
              <img
                src="/brand/next-pull-logo-navy.svg"
                alt="Next Pull"
                className={cn("h-auto dark:hidden", quiet ? "w-20" : "w-28")}
              />
              <img
                src="/brand/next-pull-logo-white.svg"
                alt="Next Pull"
                className={cn("hidden h-auto dark:block", quiet ? "w-20" : "w-28")}
              />
            </Link>
            {quiet ? (
              <span className="size-control-sm" aria-hidden="true" />
            ) : (
              <span className="text-xs font-semibold text-wax-muted">
                NEXT PULL / 2026
              </span>
            )}
          </div>
          <div
            className={cn(
              "m-auto w-full",
              quiet ? "max-w-lg py-10" : "max-w-xl py-12 sm:py-16",
            )}
          >
            <header
              className={quiet ? "mb-8 text-center" : "mb-8 sm:mb-10"}
            >
              {!quiet && (
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-accent-600 dark:text-accent-200">
                  {eyebrow}
                </p>
              )}
              <h1
                className={cn(
                  "font-display [&_em]:not-italic",
                  quiet
                    ? "mb-2 text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-balance"
                    : "my-4 text-5xl font-bold leading-[1.05] sm:text-display [&_em]:text-accent-600 dark:[&_em]:text-accent-200",
                )}
              >
                {title}
              </h1>
              <p
                className={cn(
                  "max-w-md leading-relaxed text-wax-muted",
                  quiet && "mx-auto text-sm text-pretty",
                )}
              >
                {description}
              </p>
            </header>
            {children}
            <div
              className={cn(
                "text-center text-sm text-wax-muted",
                quiet ? "mt-8" : "mt-10 border-t border-wax-line pt-6",
              )}
            >
              {footer}
            </div>
          </div>
          {!quiet && (
            <p className="mt-auto text-center text-xs font-semibold uppercase tracking-[0.08em] text-wax-muted">
              Private collection space · Secure session
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
