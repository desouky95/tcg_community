import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Share2, Trash2 } from "lucide-react";
import { api } from "../../lib/api";
import { useTcgSession } from "@tcg/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Checkbox, Field, Input } from "@tcg/ui-web";
import { ShareCollectionMenu } from "./ShareCollectionMenu";

type Details = { version: number; autoWanted: boolean };

const RESET_WORD = "RESET";

/** Start, share, export and remove one collection. Renders bare sections; the parent supplies the surface. */
export default function CollectionControls({
  id,
  title,
  revision,
  onChanged,
  onRemoved,
}: {
  id: string;
  title: string;
  revision: number;
  onChanged?: () => void;
  /** The collection is gone: the parent should drop any unsaved edits of it. */
  onRemoved?: () => void;
}) {
  const { t } = useTranslation();
  const { user } = useTcgSession();
  const queryClient = useQueryClient();
  const [details, setDetails] = useState<Details | null>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const refresh = () => {
    onChanged?.();
    void queryClient.invalidateQueries({ queryKey: ["collection-summaries"] });
    void queryClient.invalidateQueries({ queryKey: ["checklists", "cards", id] });
  };
  async function load() {
    try {
      const response = await api.http.get(`/user-checklists/${id}/details`);
      setDetails(response.data.data);
    } catch (e: any) {
      if (e.response?.status === 404) setDetails(null);
      else setError(t("collection.controls.load_error"));
    }
  }
  useEffect(() => {
    void load();
  }, [id, revision]);
  async function run(action: () => Promise<void>, failure: string) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch {
      setError(t(failure));
    } finally {
      setPending(false);
    }
  }
  const start = () =>
    run(async () => {
      await api.http.post(`/user-checklists/${id}/start`);
      await load();
      refresh();
    }, "collection.controls.start_error");
  const reset = () =>
    run(async () => {
      if (!details) return;
      await api.http.post(`/user-checklists/${id}/reset`, {
        expectedVersion: details.version,
        confirmation,
      });
      setDetails(null);
      setConfirmation("");
      refresh();
      onRemoved?.();
      setMessage(t("collection.controls.removed"));
    }, "collection.controls.remove_error");
  const setAutoWanted = (autoWanted: boolean) =>
    run(async () => {
      await api.http.put(`/user-checklists/${id}/settings`, { autoWanted });
      setDetails((current) => current && { ...current, autoWanted });
    }, "collection.controls.settings_error");
  const download = () =>
    run(async () => {
      const response = await api.http.get(`/user-checklists/${id}/export`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "collection.xlsx";
      link.click();
      URL.revokeObjectURL(url);
    }, "collection.controls.export_error");

  return (
    <section aria-labelledby="collection-controls-title" className="grid min-w-0 gap-4">
      <h2 id="collection-controls-title" className="font-display text-lg font-bold text-wax-ink">
        {t("collection.controls.title")}
      </h2>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger-600">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-wax-muted">
          {message}
        </p>
      )}
      {details === undefined ? (
        <p role="status" className="text-sm text-wax-muted">
          {t("collection.controls.loading")}
        </p>
      ) : details === null ? (
        <Button type="button" onClick={start} disabled={pending} className="w-full sm:w-fit">
          {t("collection.controls.start")}
        </Button>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {user && (
              <ShareCollectionMenu userId={user.id} checklistId={id} title={title} className="w-full justify-center">
                <Share2 aria-hidden="true" />
                {t("collection.share_collection")}
              </ShareCollectionMenu>
            )}
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={download} className="w-full">
              <Download aria-hidden="true" />
              {t("collection.controls.export")}
            </Button>
          </div>
          <label htmlFor="collection-auto-wanted" className="flex min-h-11 cursor-pointer items-start gap-2.5 text-sm font-semibold text-wax-ink">
            <Checkbox
              id="collection-auto-wanted"
              className="mt-0.5"
              checked={details.autoWanted}
              disabled={pending}
              onCheckedChange={(checked) => setAutoWanted(checked === true)}
            />
            <span>
              {t("collection.controls.auto_wanted")}
              <span className="block text-xs font-normal text-wax-muted">{t("collection.controls.auto_wanted_hint")}</span>
            </span>
          </label>
          <div className="grid gap-3 rounded-lg border border-danger-600/30 p-3">
            <div>
              <h3 className="text-sm font-bold text-danger-600">{t("collection.controls.remove_title")}</h3>
              <p className="text-xs text-wax-muted">{t("collection.controls.remove_hint")}</p>
            </div>
            <Field label={t("collection.controls.remove_confirm", { word: RESET_WORD })} htmlFor="collection-reset-confirm">
              <Input
                id="collection-reset-confirm"
                value={confirmation}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                onChange={(event) => setConfirmation(event.target.value)}
                className="text-base sm:text-sm"
              />
            </Field>
            <Button
              type="button"
              variant="outline"
              tone="danger"
              className="w-full sm:w-fit"
              disabled={pending || confirmation !== RESET_WORD}
              onClick={reset}
            >
              <Trash2 aria-hidden="true" />
              {t("collection.controls.remove")}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
