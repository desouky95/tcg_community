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

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-wax-line bg-card pb-[env(safe-area-inset-bottom)] xl:hidden [&_a]:relative [&_a]:flex [&_a]:min-h-16 [&_a]:flex-col [&_a]:items-center [&_a]:justify-center [&_a]:gap-1 [&_a]:text-utility [&_a]:text-wax-muted [&_a[aria-current=page]]:text-wax-red [&_svg]:size-5 [&_b]:absolute [&_b]:end-[20%] [&_b]:top-2 [&_b]:min-w-5 [&_b]:rounded-full [&_b]:bg-accent-500 [&_b]:text-center [&_b]:text-white" aria-label={t("nav.workspace_mobile")}>
      {links.map(({ to, label, icon: Icon, disabled }) => {
        if (disabled) return (
          <span key={to} aria-disabled="true" className="flex min-h-16 cursor-not-allowed flex-col items-center justify-center gap-1 text-utility text-wax-muted opacity-60">
            <Icon aria-hidden="true" />
            <span>{t(label)}</span>
          </span>
        );
        const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
        return (
          <Link key={to} to={to} aria-current={active ? "page" : undefined} className="focus-ring">
            <Icon aria-hidden="true" />
            <span>{t(label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
