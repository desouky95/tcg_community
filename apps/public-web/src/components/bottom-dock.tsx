import type { ReactNode } from "react";

const base = "fixed inset-x-0 bottom-0 z-40 rounded-t-xl bg-primary-500 px-4 py-3 text-primary-50 shadow-pop lg:hidden";
const safeArea = "pb-[max(0.75rem,env(safe-area-inset-bottom))]";

/**
 * Bar fixed to the bottom edge below desktop width. By default it replaces the phone tab bar
 * (`data-selection-dock`); with `aboveTabs` it sits on top of it (`data-cart-dock`). Both lift the WhatsApp button.
 */
export function BottomDock({ aboveTabs = false, children }: { aboveTabs?: boolean; children: ReactNode }) {
  return (
    <div
      {...(aboveTabs ? { "data-cart-dock": true } : { "data-selection-dock": true })}
      className={aboveTabs ? `${base} max-md:bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] md:pb-[max(0.75rem,env(safe-area-inset-bottom))]` : `${base} ${safeArea}`}
    >
      <div className="flex items-center gap-3">{children}</div>
    </div>
  );
}
