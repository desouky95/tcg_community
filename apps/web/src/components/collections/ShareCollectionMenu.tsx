import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ChevronDown } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, DropdownMenu, cn } from "@tcg/ui-web";
import { api } from "../../lib/api";

type MissingMode = "wanted" | "unowned";
type ShareSettings = { shareLists: ("missing" | "duplicates")[]; shareMissingMode: MissingMode };

type ShareCollectionMenuProps = {
  userId: string | number;
  checklistId: string;
  title: string;
  /** Trigger content: icon and label. */
  children: ReactNode;
  className?: string;
};

/** Public link of a tracked collection. What it shows is saved on the server, so editing the URL can't widen it. */
const publicCollectionUrl = (userId: string | number, checklistId: string) =>
  new URL(
    `/collectors/${encodeURIComponent(userId)}/collections/${encodeURIComponent(checklistId)}`,
    window.location.origin,
  ).toString();

const settingsPath = (checklistId: string) => `/user-checklists/${encodeURIComponent(checklistId)}/settings`;

export function ShareCollectionMenu({ userId, checklistId, title, children, className }: ShareCollectionMenuProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: saved } = useQuery({
    queryKey: ["collection-settings", checklistId],
    queryFn: async () => (await api.http.get(settingsPath(checklistId))).data.data as ShareSettings,
    enabled: open,
  });
  // The checkboxes show the saved share settings until the collector changes them.
  const [choice, setChoice] = useState<{ missing?: boolean; spares?: boolean }>({});
  const missing = choice.missing ?? saved?.shareLists.includes("missing") ?? true;
  const spares = choice.spares ?? saved?.shareLists.includes("duplicates") ?? true;

  const share = async (mode: MissingMode) => {
    try {
      const settings = (
        await api.http.put(settingsPath(checklistId), {
          shareLists: [...(missing ? ["missing"] : []), ...(spares ? ["duplicates"] : [])],
          shareMissingMode: mode,
        })
      ).data.data as ShareSettings;
      queryClient.setQueryData(["collection-settings", checklistId], settings);
    } catch {
      toast.error(t("collection.share_error"));
      return;
    }
    const url = publicCollectionUrl(userId, checklistId);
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
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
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
        <DropdownMenu.CheckboxItem checked={missing} onCheckedChange={(value) => setChoice({ ...choice, missing: value === true })} onSelect={keepOpen}>
          {t("collection.share_menu.missing")}
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.CheckboxItem checked={spares} onCheckedChange={(value) => setChoice({ ...choice, spares: value === true })} onSelect={keepOpen}>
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
        <p className="px-2.5 pt-1 pb-1.5 text-xs text-wax-muted">{t("collection.share_menu.saved_note")}</p>
        {nothing && (
          <p role="status" className="px-2.5 py-1.5 text-xs font-semibold text-danger-600">
            {t("collection.share_menu.pick_one")}
          </p>
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
