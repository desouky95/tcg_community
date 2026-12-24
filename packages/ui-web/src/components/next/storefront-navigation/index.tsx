"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Accordion } from "../../radix/accordion";
import { Button } from "../../primitives/button";
import { cn } from "../../../lib/cn";

type Destination = { label: string; href: string; image?: string };
type Group = { label: string; href?: string; items: Destination[] };
type Section = {
  id: string;
  label: string;
  href?: string;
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
    /** Phone tab bar landmark label; English fallback when absent. */
    tabs?: string;
    search?: string;
  };
};

function NavigationFeature({ item }: { item?: Destination }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <div className="relative flex min-h-64 items-end overflow-hidden rounded-xl bg-primary-500 p-5 text-white">
      <span aria-hidden="true" className="absolute inset-0 z-0 bg-accent-500 [clip-path:polygon(70%_0,100%_0,100%_100%,28%_100%)]" />
      <span aria-hidden="true" className="absolute end-6 top-6 z-0 size-8 bg-signature-lime-500 [clip-path:polygon(50%_0,61%_37%,100%_50%,61%_63%,50%_100%,39%_63%,0_50%,39%_37%)]" />
      {item?.image && !imageFailed && <motion.img key={item.image} initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} src={item.image} alt="" onError={() => setImageFailed(true)} className="absolute inset-2 z-10 h-[75%] w-[calc(100%-1rem)] object-contain" />}
      <span className="relative z-20 font-display text-xl font-semibold">{item?.label ?? "Explore the collection"}</span>
    </div>
  );
}

function DestinationList({
  group,
  viewAll,
  onNavigate,
  onPreview,
  hoverStyle = "hover:bg-wax-line/20",
}: {
  group: Group;
  viewAll: string;
  onNavigate: () => void;
  onPreview?: (item: Destination) => void;
  hoverStyle?: string;
}) {
  const pathname = usePathname();
  // Query string read after mount so server and first client render match (no hydration mismatch).
  const [search, setSearch] = useState<string | null>(null);
  useEffect(() => setSearch(window.location.search), [pathname]);
  const current = (href: string) => search !== null && href === pathname + search;
  return (
    <ul>
      {group.items.map(({ href, label, image }) => (
        <li key={`${href}:${label}`}>
          <Link
            href={href}
            prefetch={false}
            onNavigate={onNavigate}
            onMouseEnter={() => onPreview?.({ href, label, image })}
            onFocus={() => onPreview?.({ href, label, image })}
            aria-current={current(href) ? "page" : undefined}
            className={cn("focus-ring flex min-h-11 items-center rounded-md px-2 py-2 text-sm text-foreground aria-[current=page]:font-semibold aria-[current=page]:underline", hoverStyle)}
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
            className="focus-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-semibold text-brand-ink hover:underline"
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
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const openedByHover = useRef(false);
  const [preview, setPreview] = useState<Destination>();
  const section = sections.find(({ id: sectionId, href }) => sectionId === active && !href);
  const close = () => { setActive(undefined); setPreview(undefined); };

  useLayoutEffect(() => {
    const frame = panel.current;
    const body = content.current;
    if (!frame) return;
    if (!body) {
      frame.style.height = "0px";
      return;
    }
    const resize = () => { frame.style.height = `${body.offsetHeight}px`; };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(body);
    return () => observer.disconnect();
  }, [section?.id]);

  useEffect(() => {
    if (!active) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(undefined);
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setActive(undefined);
      if (root.current?.contains(document.activeElement)) trigger.current?.focus();
    }
    function onResize() {
      if (!desktop.matches) setActive(undefined);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onEscape);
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
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && openedByHover.current && !panel.current?.querySelector(":focus-visible")) close();
      }}
      className="hidden basis-full flex-wrap items-center gap-x-1 border-t border-wax-line lg:flex"
    >
      {sections.map(({ id: sectionId, label, href }) => {
        const open = active === sectionId;
        if (href) return (
          <Link
            key={sectionId}
            href={href}
            prefetch={false}
            onNavigate={close}
            onFocus={close}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") close(); }}
            className={cn(
              "focus-ring inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2.5 font-display text-sm font-semibold underline-offset-4 hover:underline xl:px-3.5 xl:text-base",
              sectionId === "offers" && "text-accent-600",
            )}
          >
            {label}
          </Link>
        );
        return (
          <button
            key={sectionId}
            id={`${id}-${sectionId}`}
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            onPointerEnter={(event) => {
              if (event.pointerType !== "mouse" || panel.current?.querySelector(":focus-visible")) return;
              trigger.current = event.currentTarget;
              openedByHover.current = true;
              setActive(sectionId);
            }}
            onClick={(event) => {
              trigger.current = event.currentTarget;
              const pinHoveredMenu = event.detail > 0 && open && openedByHover.current;
              openedByHover.current = false;
              setActive(open && !pinHoveredMenu ? undefined : sectionId);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const links = content.current?.querySelectorAll<HTMLAnchorElement>("a[href]");
              const backIntoPanel = event.shiftKey && event.currentTarget.previousElementSibling === trigger.current;
              const link = backIntoPanel ? links?.[links.length - 1] : open && !event.shiftKey ? links?.[0] : undefined;
              if (!link) return;
              event.preventDefault();
              link.focus();
            }}
            className={cn(
              "group focus-ring inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-display text-sm font-semibold hover:underline aria-expanded:underline underline-offset-4 xl:px-3.5 xl:text-base",
              sectionId === "offers" && "text-accent-600",
            )}
          >
            {label}
            <ChevronDown
              aria-hidden="true"
              className="size-4 motion-safe:transition-transform group-aria-expanded:rotate-180"
            />
          </button>
        );
      })}
      <div
        ref={panel}
        id={`${id}-panel`}
        role="region"
        aria-hidden={!section}
        aria-labelledby={section ? `${id}-${section.id}` : undefined}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const links = content.current?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [];
          if (event.shiftKey && event.target === links[0]) {
            event.preventDefault();
            trigger.current?.focus();
          }
          const nextTrigger = trigger.current?.nextElementSibling;
          if (!event.shiftKey && event.target === links[links.length - 1] && (nextTrigger instanceof HTMLButtonElement || nextTrigger instanceof HTMLAnchorElement)) {
            event.preventDefault();
            nextTrigger.focus();
          }
        }}
        className={cn(
          "absolute inset-x-0 top-[calc(100%-1px)] z-50 h-0 overflow-hidden bg-background text-foreground motion-safe:transition-[height] motion-safe:duration-[320ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]",
          section ? "shadow-pop" : "pointer-events-none",
        )}
      >
        {/* Closed panels stay in the HTML, hidden, so their category links can be crawled. */}
        {sections.filter(({ href }) => !href).map((section) => (
          <div
            key={section.id}
            ref={section.id === active ? content : undefined}
            hidden={section.id !== active}
            className="max-h-[min(70dvh,40rem)] overflow-y-auto border-b border-wax-line px-8 py-6 opacity-100 motion-safe:transition-opacity motion-safe:duration-200 motion-safe:ease-out motion-safe:starting:opacity-0"
          >
            <div className="mx-auto max-w-360">
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(14rem,25%)] gap-8">
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-8">
                {section.groups.map((group) => (
                  // A labelled section, not a heading, so menu labels stay out of every page's outline.
                  <section key={group.label} aria-label={group.label}>
                    <p className="mb-2 border-b border-wax-line px-2 pb-3 font-display text-lg font-semibold">
                      {group.label}
                    </p>
                    <DestinationList group={group} viewAll={labels.viewAll} onNavigate={close} onPreview={setPreview} hoverStyle="hover:bg-wax-line/15 hover:ring-1 hover:ring-inset hover:ring-wax-line" />
                  </section>
                ))}
                </div>
                <NavigationFeature item={preview} />
              </div>
              {section.promo && <Promotion promo={section.promo} explore={labels.explore} onNavigate={close} />}
            </div>
          </div>
        ))}
      </div>
      <div className="ms-auto flex items-center gap-3 pe-2.5">{children}</div>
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
      {sections.map((section) => section.href ? (
        <Link
          key={section.id}
          href={section.href}
          prefetch={false}
          onNavigate={onNavigate}
          className={cn(
            "focus-ring flex min-h-16 items-center border-b border-wax-line font-display text-xl font-semibold",
            section.id === "offers" && "text-accent-600",
          )}
        >
          {section.label}
        </Link>
      ) : (
        <Accordion.Item
          key={section.id}
          value={section.id}
          className="border-b border-wax-line"
        >
          <Accordion.Trigger
            className={cn(
              "min-h-16 rounded-none px-0 font-display text-xl font-semibold data-[state=open]:[&_svg]:rotate-90 rtl:data-[state=closed]:[&_svg]:rotate-180",
              section.id === "offers" && "text-accent-600",
            )}
          >
            {section.label}
          </Accordion.Trigger>
          <Accordion.Content className="px-0 pb-5 text-foreground">
            <Accordion.Root type="single" collapsible dir={dir}>
              {section.groups.map((group) => (
                <Accordion.Item key={group.label} value={group.label}>
                  <Accordion.Trigger className="min-h-12 px-0 text-base font-semibold data-[state=open]:[&_svg]:rotate-90 rtl:data-[state=closed]:[&_svg]:rotate-180">
                    {group.label}
                  </Accordion.Trigger>
                  <Accordion.Content className="ms-1 border-s border-wax-line px-0 ps-3 pb-2">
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
