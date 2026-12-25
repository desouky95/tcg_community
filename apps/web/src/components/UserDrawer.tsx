import toast from "react-hot-toast";
import {
  Compass,
  Globe,
  LogIn,
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { useContext, type RefObject } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button, Dialog, IconButton, ToggleGroup } from "@tcg/ui-web";
import { useStore } from "../store/useStore";
import { useTheme } from "./ThemeProvider";
import { useAuth, useTcgSession } from "@tcg/react-query";
import { resetOnboarding } from "./onboarding/useOnboardingTour";
import { ProtectedPageContext } from "../lib/protected-page";

export default function UserDrawer({
  isOpen,
  onClose,
  triggerRef,
}: {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: RefObject<HTMLButtonElement | null>;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const user = useStore((state) => state.user);
  const { user: tcgUser, clearSession } = useTcgSession();
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  const onProtectedPage = useContext(ProtectedPageContext);
  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
      // Public pages stay put as guest views; leave signed-in-only pages before the guard sends them to login.
      if (onProtectedPage) navigate("/dashboard", { replace: true });
      clearSession();
      useStore.getState().setUser(null);
      onClose();
    } catch {
      toast.error(t("account_menu.sign_out_error"));
    }
  };

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content
        placement="end"
        className="gap-5 p-6"
        onCloseAutoFocus={(event) => {
          if (triggerRef?.current) {
            event.preventDefault();
            triggerRef.current.focus();
          }
        }}
      >
        <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-wax-line pb-5">
          <div className="grid size-control-sm place-items-center bg-wax-navy text-wax-paper">
            <UserRound aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <Dialog.Title className="text-xl">
              {user?.fullName ?? t("account_menu.title_guest")}
            </Dialog.Title>
            <Dialog.Description className="mt-1 break-words text-sm">
              {user ? <bdi>@{user.username}</bdi> : t("account_menu.guest")}
            </Dialog.Description>
          </div>
          <Dialog.Close asChild>
            <IconButton variant="outline" aria-label={t("account_menu.close")}>
              <X aria-hidden="true" className="size-5" />
            </IconButton>
          </Dialog.Close>
        </header>
        {user && (
          <div className="flex items-center justify-between gap-4 bg-wax-navy p-4 text-wax-paper">
            <span className="text-sm font-bold uppercase">
              {t("account_menu.points")}
            </span>
            <strong className="font-display text-2xl text-wax-gold">
              {user.points}
            </strong>
          </div>
        )}
        <nav
          aria-label={t(user ? "account_menu.links" : "account_menu.guest_actions")}
          className="grid border-t border-wax-line [&_a]:flex [&_a]:min-h-control [&_a]:items-center [&_a]:gap-3 [&_a]:border-b [&_a]:border-wax-line [&_a:hover]:text-wax-red [&_svg]:size-4"
        >
          {user ? (
            <MemberLinks userId={user.id} staff={tcgUser?.role !== "user"} onClose={onClose} />
          ) : (
            <>
              <Link to="/login" onClick={onClose}>
                <LogIn aria-hidden="true" /> {t("account_menu.sign_in")}
              </Link>
              <Link to="/signup" onClick={onClose}>
                <UserPlus aria-hidden="true" /> {t("account_menu.create_account")}
              </Link>
            </>
          )}
          <a href={import.meta.env.VITE_PUBLIC_WEB_URL} className="focus-ring">
            <ShoppingBag aria-hidden="true" /> {t("account_menu.store")}
          </a>
        </nav>
        <section
          className="mt-auto grid gap-3 border-t border-wax-line pt-5"
          aria-label={t("account_menu.preferences")}
        >
          <Button
            variant="outline"
            className="justify-between"
            onClick={() =>
              void i18n.changeLanguage(i18n.language === "en" ? "ar" : "en")
            }
          >
            <Globe aria-hidden="true" className="size-4" />
            <span>{t("account_menu.language")}</span>
            <strong>{i18n.language === "en" ? "AR" : "EN"}</strong>
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm">{t("account_menu.appearance")}</span>
            <ToggleGroup.Root
              type="single"
              value={theme}
              onValueChange={(value) => {
                if (value === "light" || value === "dark" || value === "system")
                  setTheme(value);
              }}
              aria-label={t("account_menu.theme")}
            >
              <ToggleGroup.Item value="light" aria-label={t("account_menu.theme_light")}>
                <Sun aria-hidden="true" className="size-4" />
              </ToggleGroup.Item>
              <ToggleGroup.Item value="dark" aria-label={t("account_menu.theme_dark")}>
                <Moon aria-hidden="true" className="size-4" />
              </ToggleGroup.Item>
              <ToggleGroup.Item value="system">{t("account_menu.theme_auto")}</ToggleGroup.Item>
            </ToggleGroup.Root>
          </div>
        </section>
        {user && (
          <Button variant="outline" onClick={handleLogout}>
            <LogOut aria-hidden="true" className="size-4" /> {t("account_menu.sign_out")}
          </Button>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}

function MemberLinks({ userId, staff, onClose }: { userId: string | number; staff: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <>
      <Link to="/profile" onClick={onClose}>
        <UserRound aria-hidden="true" /> {t("account_menu.profile")}
      </Link>
      <Link to="/settings" onClick={onClose}>
        <Settings aria-hidden="true" /> {t("account_menu.settings")}
      </Link>
      <button
        type="button"
        className="flex min-h-control items-center gap-3 border-b border-wax-line text-start hover:text-wax-red focus-ring"
        onClick={() => {
          resetOnboarding(userId);
          onClose();
          // Routes remount per navigation, so the Desk picks the tour up again.
          navigate("/");
        }}
      >
        <Compass aria-hidden="true" /> {t("onboarding.replay")}
      </button>
      {staff && (
        <>
          <Link to="/admin" onClick={onClose}>
            <ShieldCheck aria-hidden="true" /> {t("account_menu.admin")}
          </Link>
          <Link to="/seller" onClick={onClose}>
            <Store aria-hidden="true" /> {t("account_menu.seller")}
          </Link>
        </>
      )}
    </>
  );
}
