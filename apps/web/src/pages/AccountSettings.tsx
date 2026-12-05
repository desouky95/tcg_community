import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { saveAs } from "file-saver";
import { useTcgSession } from "@tcg/react-query";
import {
  Accordion,
  Button,
  Checkbox,
  Input,
  Label,
  PageHeading,
  Select,
  Skeleton,
  StatusBadge,
} from "@tcg/ui-web";
import { api } from "../lib/api";
import { useTheme } from "../components/ThemeProvider";
import { useStore } from "../store/useStore";
import Layout from "../components/Layout";

type Preferences = {
  locale: "en" | "ar";
  theme: "system" | "light" | "dark";
  privacy: { showProfile?: boolean; showCollection?: boolean };
  communication: { email?: boolean; whatsapp?: boolean };
};
type RoutinePreferences = Pick<
  Preferences,
  "locale" | "theme" | "communication"
>;
type PrivacyExport = {
  id: number;
  status: "queued" | "ready" | "expired" | "failed";
  expiresAt: string;
};

const preferencesKey = ["account-preferences"];
const exportsKey = ["privacy-exports"];
const exportTones = {
  queued: "info",
  ready: "success",
  expired: "warning",
  failed: "danger",
} as const;
const columnHeading =
  "border-b border-wax-line pb-4 font-display text-2xl font-bold text-wax-ink";
const groupHeading = "font-bold text-wax-ink";
const muted = "text-sm leading-relaxed text-wax-muted";

async function savePreferences(patch: Partial<Preferences>) {
  return (
    await api.http.put<{ data: Preferences }>("/account/preferences", patch)
  ).data.data;
}

function SaveFeedback({
  pending,
  error,
  success,
}: {
  pending: boolean;
  error: boolean;
  success: boolean;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: "accountSettings" });
  if (error)
    return (
      <p role="alert" className="text-sm text-status-danger-fg">
        {t("saveError")}
      </p>
    );
  return (
    <p role="status" className={muted}>
      {pending ? t("saving") : success ? t("saved") : null}
    </p>
  );
}

export default function AccountSettings() {
  const { t, i18n } = useTranslation(undefined, {
    keyPrefix: "accountSettings",
  });
  const dir = i18n.dir();
  const { setTheme } = useTheme();
  const { clearSession } = useTcgSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [routineDraft, setRoutineDraft] = useState<Partial<RoutinePreferences>>(
    {},
  );
  const [visibilityDraft, setVisibilityDraft] = useState<
    Preferences["privacy"]
  >({});
  const [actionPanel, setActionPanel] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");

  const preferences = useQuery({
    queryKey: preferencesKey,
    queryFn: async () =>
      (await api.http.get<{ data: Preferences }>("/account/preferences")).data
        .data,
  });
  const exports = useQuery({
    queryKey: exportsKey,
    queryFn: async () =>
      (
        await api.http.get<{ data: PrivacyExport[] }>(
          "/account/privacy-exports",
        )
      ).data.data,
    select: (records) => records[0],
  });
  const saved = preferences.data;
  const locale = routineDraft.locale ?? saved?.locale;
  const theme = routineDraft.theme ?? saved?.theme;
  const email =
    routineDraft.communication?.email ?? saved?.communication.email ?? false;
  const whatsapp =
    routineDraft.communication?.whatsapp ??
    saved?.communication.whatsapp ??
    false;
  const showProfile =
    visibilityDraft.showProfile ?? saved?.privacy.showProfile ?? true;
  const showCollection =
    visibilityDraft.showCollection ?? saved?.privacy.showCollection ?? true;
  const routineChanged =
    saved &&
    (locale !== saved.locale ||
      theme !== saved.theme ||
      email !== (saved.communication.email ?? false) ||
      whatsapp !== (saved.communication.whatsapp ?? false));
  const visibilityChanged =
    saved &&
    (showProfile !== (saved.privacy.showProfile ?? true) ||
      showCollection !== (saved.privacy.showCollection ?? true));

  const routine = useMutation({
    mutationFn: savePreferences,
    onSuccess: async (result) => {
      await queryClient.cancelQueries({ queryKey: preferencesKey });
      queryClient.setQueryData(preferencesKey, result);
      setRoutineDraft({});
      setTheme(result.theme);
      await i18n.changeLanguage(result.locale);
    },
  });
  const visibility = useMutation({
    mutationFn: (privacy: Preferences["privacy"]) =>
      savePreferences({ privacy }),
    onSuccess: async (result) => {
      await queryClient.cancelQueries({ queryKey: preferencesKey });
      queryClient.setQueryData(preferencesKey, result);
      setVisibilityDraft({});
    },
  });
  const requestExport = useMutation({
    mutationFn: async () =>
      (await api.http.post<{ data: PrivacyExport }>("/account/privacy-exports"))
        .data.data,
    onSuccess: async (record) => {
      await queryClient.cancelQueries({ queryKey: exportsKey });
      queryClient.setQueryData<PrivacyExport[]>(exportsKey, (previous) => [
        record,
        ...(previous ?? []),
      ]);
    },
  });
  const downloadExport = useMutation({
    mutationFn: async (id: number) => {
      const file = await api.http.get<Blob>(
        `/account/privacy-exports/${id}/download`,
        { responseType: "blob" },
      );
      saveAs(file.data, "nextpull-personal-data.json");
    },
    onError: () => {
      void exports.refetch();
    },
  });
  const accountAction = useMutation({
    mutationFn: async (action: "deactivate" | "delete") => {
      if (action === "deactivate")
        await api.http.post("/account/deactivate", { confirmation });
      else
        await api.http.post("/account/privacy-deletions", {
          confirmation,
          password,
        });
    },
    onSuccess: () => {
      clearSession();
      useStore.getState().setUser(null);
      navigate("/login");
    },
  });
  const busy =
    routine.isPending || visibility.isPending || accountAction.isPending;
  const exportBusy =
    requestExport.isPending || downloadExport.isPending || exports.isFetching;
  const latest = exports.data;
  const expiresAt = latest ? new Date(latest.expiresAt) : undefined;
  const exportStatus = latest?.status;

  function editRoutine(patch: Partial<RoutinePreferences>) {
    routine.reset();
    setRoutineDraft({ ...routineDraft, ...patch });
  }

  const controls = { showProfile, showCollection };
  const preferenceError = preferences.isError && !saved;
  const loadState = preferenceError ? (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert" className="text-sm text-status-danger-fg">
        {t("loadError")}
      </p>
      <Button
        size="sm"
        variant="outline"
        loading={preferences.isFetching}
        onClick={() => void preferences.refetch()}
      >
        {t("retry")}
      </Button>
    </div>
  ) : (
    <div role="status" className="grid gap-3">
      <span className="sr-only">{t("loading")}</span>
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );

  return (
    <Layout>
      <div className="mx-auto w-full max-w-5xl px-3 pt-5 sm:px-0 md:pt-0">
        <PageHeading
          title={t("title")}
          size="3xl"
          className="items-center gap-4"
          actions={
            <Button asChild variant="outline" tone="primary" size="sm">
              <Link to="/profile/edit">{t("editProfile")}</Link>
            </Button>
          }
        />
        <nav
          aria-label={t("navigation")}
          className="mt-5 flex flex-wrap gap-2 lg:hidden"
        >
          <Button asChild variant="outline" tone="primary" size="sm">
            <a href="#settings-preferences">{t("preferences")}</a>
          </Button>
          <Button asChild variant="outline" tone="primary" size="sm">
            <a href="#settings-privacy">{t("privacy")}</a>
          </Button>
        </nav>

        <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-2 lg:gap-0">
          <section
            aria-labelledby="settings-preferences"
            className="min-w-0 lg:pe-8 xl:pe-12"
          >
            <h2
              id="settings-preferences"
              tabIndex={-1}
              className={`${columnHeading} scroll-mt-28`}
            >
              {t("preferences")}
            </h2>
            <div className="pt-5">
              {saved ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!busy && routineChanged && locale && theme)
                      routine.mutate({
                        locale,
                        theme,
                        communication: { email, whatsapp },
                      });
                  }}
                >
                  <fieldset disabled={routine.isPending} className="grid gap-4">
                    <legend className={`${groupHeading} mb-4`}>
                      {t("appearance")}
                    </legend>
                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-3">
                      <Label htmlFor="settings-language">{t("language")}</Label>
                      <Select.Root
                        dir={dir}
                        value={locale}
                        disabled={routine.isPending}
                        onValueChange={(value) =>
                          editRoutine({
                            locale: value as Preferences["locale"],
                          })
                        }
                      >
                        <Select.Trigger
                          id="settings-language"
                          className="min-w-0"
                        >
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          <Select.Item value="en">
                            <span lang="en">English</span>
                          </Select.Item>
                          <Select.Item value="ar">
                            <span lang="ar">العربية</span>
                          </Select.Item>
                        </Select.Content>
                      </Select.Root>
                      <Label htmlFor="settings-theme">{t("theme")}</Label>
                      <Select.Root
                        dir={dir}
                        value={theme}
                        disabled={routine.isPending}
                        onValueChange={(value) =>
                          editRoutine({ theme: value as Preferences["theme"] })
                        }
                      >
                        <Select.Trigger id="settings-theme" className="min-w-0">
                          <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                          <Select.Item value="system">
                            {t("system")}
                          </Select.Item>
                          <Select.Item value="light">{t("light")}</Select.Item>
                          <Select.Item value="dark">{t("dark")}</Select.Item>
                        </Select.Content>
                      </Select.Root>
                    </div>
                  </fieldset>
                  <div className="mt-6 border-t border-wax-line pt-5">
                    <fieldset disabled={routine.isPending}>
                      <legend className={`${groupHeading} mb-1`}>
                        {t("communications")}
                      </legend>
                      <Label className="flex min-h-control-sm cursor-pointer items-center gap-3">
                        <Checkbox
                          checked={email}
                          disabled={routine.isPending}
                          onCheckedChange={(checked) =>
                            editRoutine({
                              communication: {
                                email: checked === true,
                                whatsapp,
                              },
                            })
                          }
                        />
                        {t("email")}
                      </Label>
                      <Label className="flex min-h-control-sm cursor-pointer items-center gap-3">
                        <Checkbox
                          checked={whatsapp}
                          disabled={routine.isPending}
                          onCheckedChange={(checked) =>
                            editRoutine({
                              communication: {
                                email,
                                whatsapp: checked === true,
                              },
                            })
                          }
                        />
                        {t("whatsapp")}
                      </Label>
                    </fieldset>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button
                      type="submit"
                      tone="primary"
                      size="sm"
                      loading={routine.isPending}
                      disabled={busy || !routineChanged}
                    >
                      {t("savePreferences")}
                    </Button>
                    <SaveFeedback
                      pending={routine.isPending}
                      error={routine.isError}
                      success={routine.isSuccess}
                    />
                  </div>
                </form>
              ) : (
                loadState
              )}
            </div>
          </section>

          <section
            aria-labelledby="settings-privacy"
            className="min-w-0 lg:border-s lg:border-wax-line lg:ps-8 xl:ps-12"
          >
            <h2
              id="settings-privacy"
              tabIndex={-1}
              className={`${columnHeading} scroll-mt-28`}
            >
              {t("privacy")}
            </h2>
            <div className="pt-5">
              {saved ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!busy && visibilityChanged) visibility.mutate(controls);
                  }}
                >
                  <fieldset disabled={visibility.isPending}>
                    <legend className={`${groupHeading} mb-1`}>
                      {t("visibility")}
                    </legend>
                    {(["showProfile", "showCollection"] as const).map((key) => (
                      <Label
                        key={key}
                        className="flex min-h-control-sm cursor-pointer items-center gap-3"
                      >
                        <Checkbox
                          checked={controls[key]}
                          disabled={visibility.isPending}
                          onCheckedChange={(checked) => {
                            visibility.reset();
                            setVisibilityDraft({
                              ...visibilityDraft,
                              [key]: checked === true,
                            });
                          }}
                        />
                        {t(key)}
                      </Label>
                    ))}
                  </fieldset>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button
                      type="submit"
                      tone="primary"
                      size="sm"
                      loading={visibility.isPending}
                      disabled={busy || !visibilityChanged}
                    >
                      {t("saveVisibility")}
                    </Button>
                    <SaveFeedback
                      pending={visibility.isPending}
                      error={visibility.isError}
                      success={visibility.isSuccess}
                    />
                  </div>
                </form>
              ) : (
                loadState
              )}
            </div>

            <section className="mt-6 space-y-3 border-t border-wax-line pt-5">
              <h3 className={groupHeading}>{t("export")}</h3>
              <p className={muted}>{t("exportDescription")}</p>
              {exports.isPending && (
                <p role="status" className={muted}>
                  {t("loadingExport")}
                </p>
              )}
              {exports.isError && (
                <div className="flex flex-wrap items-center gap-3">
                  <p role="alert" className="text-sm text-status-danger-fg">
                    {t("exportLoadError")}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={exports.isFetching}
                    onClick={() => void exports.refetch()}
                  >
                    {t("retry")}
                  </Button>
                </div>
              )}
              {latest && exportStatus && (
                <div
                  role="status"
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  <span className="font-semibold">{t("latestExport")}</span>
                  <StatusBadge tone={exportTones[exportStatus]}>
                    {t(`exportStatus.${exportStatus}`)}
                  </StatusBadge>
                  {exportStatus === "ready" && expiresAt && (
                    <span className={muted}>
                      {t("expiresOn", {
                        date: expiresAt.toLocaleDateString(i18n.language, {
                          dateStyle: "medium",
                        }),
                      })}
                    </span>
                  )}
                </div>
              )}
              {!exports.isPending &&
                !exports.isError &&
                (exportStatus === "queued" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    tone="primary"
                    loading={exports.isFetching}
                    disabled={accountAction.isPending}
                    onClick={() => void exports.refetch()}
                  >
                    {t("refreshExport")}
                  </Button>
                ) : exportStatus === "ready" && latest ? (
                  <Button
                    size="sm"
                    variant="outline"
                    tone="primary"
                    loading={downloadExport.isPending}
                    disabled={exportBusy || accountAction.isPending}
                    onClick={() => downloadExport.mutate(latest.id)}
                  >
                    {t("downloadExport")}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    tone="primary"
                    loading={requestExport.isPending}
                    disabled={exportBusy || accountAction.isPending}
                    onClick={() => {
                      downloadExport.reset();
                      requestExport.mutate();
                    }}
                  >
                    {t(latest ? "requestNewExport" : "requestExport")}
                  </Button>
                ))}
              {requestExport.isError && (
                <p role="alert" className="text-sm text-status-danger-fg">
                  {t("exportRequestError")}
                </p>
              )}
              {downloadExport.isError && (
                <p role="alert" className="text-sm text-status-danger-fg">
                  {t("exportDownloadError")}
                </p>
              )}
            </section>

            <section className="mt-6 border-t border-wax-line pt-5">
              <h3 className={`${groupHeading} mb-2`}>{t("access")}</h3>
              <Accordion.Root
                type="single"
                collapsible
                dir={dir}
                value={actionPanel}
                disabled={accountAction.isPending}
                onValueChange={(value) => {
                  setActionPanel(value);
                  setConfirmation("");
                  setPassword("");
                  accountAction.reset();
                }}
              >
                {(["deactivate", "delete"] as const).map((action) => (
                  <Accordion.Item
                    value={action}
                    key={action}
                    className="group border-b border-wax-line last:border-b-0"
                  >
                    <Accordion.Trigger
                      className="px-0 rtl:[&>svg]:-scale-x-100"
                      aria-describedby={`settings-${action}-description`}
                    >
                      {t(action)}
                    </Accordion.Trigger>
                    <p
                      id={`settings-${action}-description`}
                      className={`${muted} pb-3`}
                    >
                      {t(`${action}Description`)}
                    </p>
                    <Accordion.Content className="px-0">
                      <form
                        className="grid gap-3 pb-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          if (
                            !busy &&
                            !requestExport.isPending &&
                            !downloadExport.isPending &&
                            confirmation ===
                              (action === "delete" ? "DELETE" : "DEACTIVATE") &&
                            (action !== "delete" || password)
                          )
                            accountAction.mutate(action);
                        }}
                      >
                        {action === "delete" && (
                          <div className="grid gap-2">
                            <Label htmlFor="settings-current-password">
                              {t("password")}
                            </Label>
                            <Input
                              id="settings-current-password"
                              type="password"
                              autoComplete="current-password"
                              value={password}
                              disabled={accountAction.isPending}
                              onChange={(event) =>
                                setPassword(event.target.value)
                              }
                            />
                          </div>
                        )}
                        <div className="grid gap-2">
                          <Label htmlFor={`settings-${action}-confirmation`}>
                            {t(`${action}Confirmation`)}
                          </Label>
                          <Input
                            id={`settings-${action}-confirmation`}
                            dir="ltr"
                            autoComplete="off"
                            spellCheck={false}
                            value={confirmation}
                            disabled={accountAction.isPending}
                            onChange={(event) =>
                              setConfirmation(event.target.value)
                            }
                          />
                        </div>
                        <Button
                          type="submit"
                          tone="danger"
                          size="sm"
                          className="justify-self-start"
                          loading={accountAction.isPending}
                          disabled={
                            busy ||
                            requestExport.isPending ||
                            downloadExport.isPending ||
                            confirmation !==
                              (action === "delete" ? "DELETE" : "DEACTIVATE") ||
                            (action === "delete" && !password)
                          }
                        >
                          {t(`${action}Submit`)}
                        </Button>
                        {accountAction.isError && (
                          <p
                            role="alert"
                            className="text-sm text-status-danger-fg"
                          >
                            {t(`${action}Error`)}
                          </p>
                        )}
                      </form>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </section>
          </section>
        </div>
      </div>
    </Layout>
  );
}
