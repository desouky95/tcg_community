import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, MessageCircle, Repeat, UserRound, Library } from "lucide-react";

const links = [
  { to: "/", label: "nav.desk", icon: LayoutDashboard },
  { to: "/my-collections", label: "nav.collections_short", icon: Library },
  { to: "/swapping", label: "nav.swaps_soon_short", icon: Repeat },
  { to: "/chat", label: "nav.messages_soon_short", icon: MessageCircle, disabled: true },
  { to: "/profile", label: "nav.profile", icon: UserRound },
];

export default function MobileNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const ref = useRef<HTMLElement>(null);

  // Labels can wrap, so the height varies: publish it for bars that sit above the nav. Hidden at xl, it reads 0.
  useLayoutEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    const root = document.documentElement.style;
    const observer = new ResizeObserver(() => root.setProperty("--mobile-nav-h", `${nav.offsetHeight}px`));
    observer.observe(nav);
    return () => {
      observer.disconnect();
      root.removeProperty("--mobile-nav-h");
    };
  }, []);

  return (
    <nav ref={ref} className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-wax-line bg-card pb-[env(safe-area-inset-bottom)] text-center xl:hidden [&>*]:flex [&>*]:min-h-16 [&>*]:flex-col [&>*]:items-center [&>*]:gap-1 [&>*]:py-2 [&>*]:text-utility [&>*]:text-wax-muted [&_a]:relative [&_a[aria-current=page]]:text-wax-red [&_svg]:size-5 [&_svg]:shrink-0 [&_b]:absolute [&_b]:end-[20%] [&_b]:top-2 [&_b]:min-w-5 [&_b]:rounded-full [&_b]:bg-accent-500 [&_b]:text-center [&_b]:text-white" aria-label={t("nav.workspace_mobile")}>
      {links.map(({ to, label, icon: Icon, disabled }) => {
        if (disabled) return (
          <span key={to} aria-disabled="true" className="cursor-not-allowed opacity-60">
            <Icon aria-hidden="true" />
            <span>{t(label)}</span>
          </span>
        );
        const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
        return (
          <Link key={to} to={to} data-tour={`nav:${to}`} aria-current={active ? "page" : undefined} className="focus-ring">
            <Icon aria-hidden="true" />
            <span>{t(label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
