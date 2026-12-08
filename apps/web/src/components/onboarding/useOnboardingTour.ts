import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import useStore from "../../store/useStore";

type TourStage = "desk" | "collectionStart" | "collectionTracker";
type StageState = "done" | "skipped";
type Progress = Partial<Record<TourStage, StageState>>;

const tour = (name: string) => `[data-tour="${name}"]`;

/** `target` is a CSS selector; steps without one are centred, steps whose target is not on screen are dropped. */
const STAGES: Record<TourStage, { key: string; target?: string }[]> = {
  desk: [
    { key: "welcome" },
    { key: "search", target: tour("search") },
    { key: "categories", target: tour("categories") },
    { key: "first_checklist", target: `${tour("catalogue-results")} a` },
    { key: "my_collections", target: tour("nav:/my-collections") },
    { key: "swaps", target: tour("nav:/swapping") },
    { key: "account", target: tour("account-menu") },
  ],
  collectionStart: [
    { key: "intro" },
    { key: "community", target: tour("community-stats") },
    { key: "card_list", target: `${tour("card-rows")} tr` },
    { key: "actions", target: tour("collection-actions") },
    { key: "start", target: tour("start-tracking") },
  ],
  collectionTracker: [
    { key: "progress", target: tour("collection-progress") },
    { key: "search", target: tour("card-search") },
    { key: "view", target: tour("card-view") },
    { key: "show", target: tour("card-show") },
    // Only one of the two is on screen: the quick-tap grid or the table.
    { key: "tiles", target: `${tour("card-tiles")} > *` },
    { key: "table", target: `${tour("card-rows")} tr` },
    { key: "actions", target: tour("collection-actions") },
  ],
};

const storageKey = (userId: string | number) => `np.onboarding.v1:${userId}`;

/** null = storage unavailable; corrupt data counts as "nothing seen". */
function load(userId: string | number): Progress | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Progress) : {};
  } catch {
    return {};
  }
}

function save(userId: string | number, stage: TourStage, state: StageState) {
  const progress = load(userId);
  if (!progress) return false;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({ ...progress, [stage]: state }));
    return true;
  } catch {
    return false;
  }
}

export function resetOnboarding(userId: string | number) {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // Storage unavailable: nothing to reset.
  }
}

// A target can have a desktop and a mobile twin (e.g. the two navs); take the one on screen.
const visible = (selector: string) =>
  Array.from(document.querySelectorAll(selector)).find((el) => el.getClientRects().length > 0);

/**
 * Runs `stage` once per user when `ready` turns true. Stages after the Desk wait until the
 * Desk tour was seen, so a deep link does not open with the second half of the tour.
 */
export function useOnboardingTour(stage: TourStage, ready: boolean) {
  const { t } = useTranslation();
  const userId = useStore((s) => s.user?.id);

  useEffect(() => {
    if (!ready || userId == null) return;
    const progress = load(userId);
    if (!progress || progress[stage] || (stage !== "desk" && !progress.desk)) return;

    let active: ReturnType<typeof driver> | undefined;
    // Let loaders, layout animations and the sticky header settle before measuring targets.
    const timer = window.setTimeout(() => {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      useStore.getState().setHideHeader(false);

      const steps: DriveStep[] = STAGES[stage].flatMap(({ key, target }) => {
        const element = target ? visible(target) : undefined;
        if (target && !element) return [];
        return [
          {
            element,
            popover: {
              title: t(`onboarding.${stage}.${key}.title`),
              description: t(`onboarding.${stage}.${key}.description`),
            },
          },
        ];
      });
      // Seen once shown, so a reload or navigation mid-tour does not replay it; "done" upgrades it.
      if (!steps.length || !save(userId, stage, "skipped")) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      active = driver({
        steps,
        animate: !reduceMotion,
        smoothScroll: !reduceMotion,
        showProgress: steps.length > 1,
        // driver.js fills {{current}}/{{total}}; pass them through i18next untouched.
        progressText: t("onboarding.progress", { current: "{{current}}", total: "{{total}}" }),
        nextBtnText: t("onboarding.next"),
        prevBtnText: t("onboarding.back"),
        doneBtnText: t("onboarding.done"),
        closeBtnLabel: t("onboarding.skip"),
        popoverClass: "np-tour",
        stagePadding: 6,
        stageRadius: 8,
        overlayOpacity: 0.55,
        onDestroyed: (_el, _step, { reason }) => {
          if (reason === "done") save(userId, stage, "done");
        },
      });
      active.drive();
    }, 500);

    return () => {
      window.clearTimeout(timer);
      active?.destroy();
    };
  }, [ready, stage, t, userId]);
}
