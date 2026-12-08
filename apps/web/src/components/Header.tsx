import { useTranslation } from "react-i18next";
import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  MessageCircle,
  Repeat,
  UserRound, Library
} from "lucide-react";
import {
  Button,
  PublicHeader,
  type LinkComponent, AnimatedBrandLogo
} from "@tcg/ui-web";
import { useStore } from "../store/useStore";
import UserDrawer from "./UserDrawer";
import { motion } from "motion/react";

type HeaderProps = {
  variant: "public" | "workspace";
  hideNav?: boolean;
};

const RouterLink: LinkComponent = ({ href, ...props }) => (
  <Link to={href} {...props} />
);

const workspaceLinks = [
  { to: "/", label: "nav.desk", icon: LayoutDashboard },
  { to: "/my-collections", label: "nav.my_collections", icon: Library },
  { to: "/swapping", label: "nav.swaps_soon", icon: Repeat },
  { to: "/chat", label: "nav.messages_soon", icon: MessageCircle, disabled: true },
  { to: "/profile", label: "nav.profile", icon: UserRound },
];

export default function Header({
  variant,
  hideNav = false,
}: HeaderProps) {
  const { t } = useTranslation();
  const user = useStore((state) => state.user);
  const location = useLocation();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const accountTrigger = useRef<HTMLButtonElement>(null);

  const hideHeader = useStore((s) => s.hideHeader);
  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  if (variant === "workspace") {
    return (
      <>
        <motion.header
          layoutId="workspace-header"
          animate={{
            opacity: hideHeader ? 0 : 1,
            y: hideHeader ? -140 : 0,
            transition: {
              ease: "anticipate",
              duration: 0.2,
            },
          }}
          id="workspace-header"
          className="relative workspace-header z-40 grid min-h-20 grid-cols-[auto_1fr] items-center gap-6 border-t-4 border-b border-t-accent-500 border-b-wax-line bg-card px-4 xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:px-10"
          data-header-variant="workspace"
        >
          <Link
            to={"/"}
            className="flex shrink-0 items-center focus-ring"
            aria-label="Next Pull collector desk"
          >
            <div className="w-20 text-accent-500">
              <AnimatedBrandLogo/>
            </div>
          </Link>

          {user && !hideNav && (
            <nav
              className="hidden h-20 items-stretch justify-self-center xl:flex [&>a]:relative [&>a]:flex [&>a]:items-center [&>a]:gap-2 [&>a]:border-b-2 [&>a]:border-transparent [&>a]:px-3 [&>a]:text-sm [&>a]:font-bold [&>a]:text-wax-muted [&>a:hover]:text-wax-ink [&>a[aria-current=page]]:border-accent-500 [&>a[aria-current=page]]:text-wax-ink [&_svg]:size-4 [&_b]:inline-flex [&_b]:min-w-5 [&_b]:items-center [&_b]:justify-center [&_b]:rounded-full [&_b]:bg-accent-500 [&_b]:text-utility [&_b]:text-white"
              aria-label={t("nav.workspace")}
            >
              {workspaceLinks.map(({ to, label, icon: Icon, disabled }) => disabled ? (
                <span key={to} aria-disabled="true" className="relative flex cursor-not-allowed items-center gap-2 border-b-2 border-transparent px-3 text-sm font-bold text-wax-muted opacity-60">
                  <Icon aria-hidden="true" />
                  <span>{t(label)}</span>
                </span>
              ) : (
                <Link
                  key={to}
                  to={to}
                  data-tour={`nav:${to}`}
                  className="focus-ring"
                  aria-current={isActive(to) ? "page" : undefined}
                >
                  <Icon aria-hidden="true" />
                  <span>{t(label)}</span>
                </Link>
              ))}
            </nav>
          )}

          <div className="flex items-center justify-self-end gap-3">
            <Button
              variant="outline"
              size="sm"
              ref={accountTrigger}
              type="button"
              data-tour="account-menu"
              onClick={() => setIsDrawerOpen(true)}
              className="[&_span]:hidden [&_span]:font-mono [&_span]:text-utility md:[&_span]:block [&_svg]:size-8 [&_svg]:bg-wax-navy [&_svg]:p-2 [&_svg]:text-wax-paper focus-ring"
              aria-label="Open account menu"
            >
              <span>{user ? `${user.points} pts` : "Guest"}</span>
              <UserRound aria-hidden="true" />
            </Button>
          </div>
        </motion.header>
        <UserDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          triggerRef={accountTrigger}
        />
      </>
    );
  }

  return (
    <PublicHeader
      Link={RouterLink}
      currentPath={location.pathname}
      authenticated={Boolean(user)}
      isNext={false}
    />
  );
}
