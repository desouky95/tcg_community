import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ChevronDown } from "lucide-react";
import { Button, DropdownMenu, cn } from "@tcg/ui-web";

type MissingMode = "wanted" | "unowned";

type ShareCollectionMenuProps = {
  userId: string | number;
  checklistId: string;
  title: string;
  /** Trigger content: icon and label. */
  children: ReactNode;
  className?: string;
};

/** Public link of a tracked collection; options only shape the shared view and never change saved lists. */
const publicCollectionUrl = (
  userId: string | number,
  checklistId: string,
  options: { missing: boolean; spares: boolean; mode: MissingMode },
) => {
  const url = new URL(
    `/collectors/${encodeURIComponent(userId)}/collections/${encodeURIComponent(checklistId)}`,
    window.location.origin,
  );
  if (!(options.missing && options.spares)) {
    url.searchParams.set("lists", options.missing ? "missing" : "duplicates");
  }
  if (options.missing && options.mode === "unowned") url.searchParams.set("missing", "unowned");
  return url.toString();
};

export function ShareCollectionMenu({ userId, checklistId, title, children, className }: ShareCollectionMenuProps) {
  const { t } = useTranslation();
  const [missing, setMissing] = useState(true);
  const [spares, setSpares] = useState(true);

  const share = async (mode: MissingMode) => {
    const url = publicCollectionUrl(userId, checklistId, { missing, spares, mode });
    // Phones get the native share sheet; elsewhere the link goes to the clipboard.
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("collection.share_copied"));
    } catch {
      toast.error(t("collection.share_error"));
    }
  };

  // Keep the menu open while toggling sections.
  const keepOpen = (event: Event) => event.preventDefault();
  const nothing = !missing && !spares;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={cn("whitespace-nowrap", className)}
          aria-label={t("collection.share_collection")}
        >
          {children}
          <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" className="w-72 max-w-[calc(100vw-2rem)]">
        <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-xs font-semibold text-wax-muted">
          {t("collection.share_menu.include")}
        </DropdownMenu.Label>
        <DropdownMenu.CheckboxItem checked={missing} onCheckedChange={setMissing} onSelect={keepOpen}>
          {t("collection.share_menu.missing")}
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.CheckboxItem checked={spares} onCheckedChange={setSpares} onSelect={keepOpen}>
          {t("collection.share_menu.spares")}
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.Separator />
        <DropdownMenu.Item disabled={nothing} onSelect={() => void share("wanted")} className="flex-col items-start gap-0.5">
          <span className="font-semibold">{t("collection.share_menu.saved")}</span>
          <span className="text-xs text-wax-muted">{t("collection.share_menu.saved_hint")}</span>
        </DropdownMenu.Item>
        <DropdownMenu.Item disabled={!missing} onSelect={() => void share("unowned")} className="flex-col items-start gap-0.5">
          <span className="font-semibold">{t("collection.share_menu.unowned")}</span>
          <span className="text-xs text-wax-muted">{t("collection.share_menu.unowned_hint")}</span>
        </DropdownMenu.Item>
        {nothing && (
          <p role="status" className="px-2.5 py-1.5 text-xs font-semibold text-danger-600">
            {t("collection.share_menu.pick_one")}
          </p>
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
