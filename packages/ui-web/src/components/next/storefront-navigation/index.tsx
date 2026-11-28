"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Accordion } from "../../radix/accordion";
import { Button } from "../../primitives/button";
import { cn } from "../../../lib/cn";

type Destination = { label: string; href: string };
type Group = { label: string; href?: string; items: Destination[] };
type Section = {
  id: string;
  label: string;
  groups: Group[];
  promo?: { title: string; description: string; href: string };
};

export type StorefrontNavigation = {
  dir: "ltr" | "rtl";
  sections: Section[];
  labels: {
    primary: string;
    mobile: string;
    open: string;
    close: string;
    title: string;
    home: string;
    signIn: string;
    account: string;
    shop: string;
    viewAll: string;
    explore: string;
  };
};

function DestinationList({
  group,
  viewAll,
  onNavigate,
}: {
  group: Group;
  viewAll: string;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const current = (href: string) =>
    typeof window !== "undefined" && href === pathname + window.location.search;
  return (
    <ul>
      {group.items.map(({ href, label }) => (
        <li key={`${href}:${label}`}>
          <Link
            href={href}
            prefetch={false}
            onNavigate={onNavigate}
            aria-current={current(href) ? "page" : undefined}
            className="focus-ring flex min-h-11 items-center rounded-md px-2 py-2 text-sm text-foreground hover:bg-wax-line/20 aria-[current=page]:font-semibold aria-[current=page]:underline"
          >
            {label}
          </Link>
        </li>
      ))}
      {group.href && (
        <li>
          <Link
            href={group.href}
            prefetch={false}
            onNavigate={onNavigate}
            aria-label={`${viewAll} · ${group.label}`}
            className="focus-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-semibold text-primary-500 hover:underline"
          >
            {viewAll}
            <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
          </Link>
        </li>
      )}
    </ul>
  );
}

function Promotion({
  promo,
  explore,
  onNavigate,
}: {
  promo: NonNullable<Section["promo"]>;
  explore: string;
  onNavigate: () => void;
}) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg bg-primary-500 px-4 py-4 text-white sm:px-5">
      <div>
        <p className="font-display text-lg font-semibold">{promo.title}</p>
        <p className="mt-1 text-sm text-white/90">{promo.description}</p>
      </div>
      <Button asChild tone="accent" size="sm">
        <Link href={promo.href} prefetch={false} onNavigate={onNavigate}>
          {explore}
          <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
        </Link>
      </Button>
    </div>
  );
}

export function DesktopStorefrontNavigation({
  navigation: { dir, sections, labels },
  children,
}: {
  navigation: StorefrontNavigation;
  children: ReactNode;
}) {
  const [active, setActive] = useState<string>();
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => setActive(undefined);

  useEffect(() => {
    if (!active) return;

    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(undefined);
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setActive(undefined);
      trigger.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    const desktop = window.matchMedia("(min-width: 64rem)");
    function onResize() {
      if (!desktop.matches) setActive(undefined);
    }
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
      desktop.removeEventListener("change", onResize);
    };
  }, [active]);

  return (
    <nav
      ref={root}
      aria-label={labels.primary}
      dir={dir}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      className="hidden basis-full flex-wrap items-center gap-x-2 border-t border-wax-line lg:flex"
    >
      {sections.map((section) => {
        const open = active === section.id;
        const panel = `${id}-${section.id}`;
        return (
          <div key={section.id}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panel}
              onClick={(event) => {
                trigger.current = event.currentTarget;
                setActive(open ? undefined : section.id);
              }}
              className={cn(
                "group focus-ring inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-display text-sm font-semibold hover:bg-wax-line/20 aria-expanded:bg-wax-line/25 aria-expanded:underline xl:px-3.5 xl:text-base",
                section.id === "offers" && "text-accent-600",
              )}
            >
              {section.label}
              <ChevronDown
                aria-hidden="true"
                className="size-4 motion-safe:transition-transform group-aria-expanded:rotate-180"
              />
            </button>
            <div
              id={panel}
              hidden={!open}
              className="absolute inset-x-0 top-full z-50 max-h-[min(70dvh,40rem)] overflow-y-auto border-b border-wax-line bg-background px-8 py-6 text-foreground shadow-pop"
            >
              {open && (
                <div className="mx-auto max-w-360">
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-8">
                    {section.groups.map((group) => (
                      <section key={group.label}>
                        <h2 className="mb-2 border-b border-wax-line px-2 pb-3 font-display text-lg font-semibold">
                          {group.label}
                        </h2>
                        <DestinationList
                          group={group}
                          viewAll={labels.viewAll}
                          onNavigate={close}
                        />
                      </section>
                    ))}
                  </div>
                  {section.promo && (
                    <Promotion
                      promo={section.promo}
                      explore={labels.explore}
                      onNavigate={close}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <div className="ms-auto flex items-center gap-4">{children}</div>
    </nav>
  );
}

export function MobileStorefrontNavigation({
  navigation: { sections, labels, dir },
  onNavigate,
}: {
  navigation: StorefrontNavigation;
  onNavigate: () => void;
}) {
  return (
    <Accordion.Root type="single" collapsible dir={dir}>
      {sections.map((section) => (
        <Accordion.Item
          key={section.id}
          value={section.id}
          className="border-b border-wax-line"
        >
          <Accordion.Trigger
            className={cn(
              "font-display text-lg data-[state=open]:bg-wax-line/20 data-[state=open]:[&_svg]:rotate-90 rtl:data-[state=closed]:[&_svg]:rotate-180",
              section.id === "offers" && "text-accent-600",
            )}
          >
            {section.label}
          </Accordion.Trigger>
          <Accordion.Content className="text-foreground">
            <Accordion.Root type="single" collapsible dir={dir}>
              {section.groups.map((group) => (
                <Accordion.Item key={group.label} value={group.label}>
                  <Accordion.Trigger className="data-[state=open]:[&_svg]:rotate-90 rtl:data-[state=closed]:[&_svg]:rotate-180">
                    {group.label}
                  </Accordion.Trigger>
                  <Accordion.Content className="border-s border-wax-line">
                    <DestinationList
                      group={group}
                      viewAll={labels.viewAll}
                      onNavigate={onNavigate}
                    />
                  </Accordion.Content>
                </Accordion.Item>
              ))}
            </Accordion.Root>
            {section.promo && (
              <Promotion
                promo={section.promo}
                explore={labels.explore}
                onNavigate={onNavigate}
              />
            )}
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
