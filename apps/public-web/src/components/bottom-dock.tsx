import type { ReactNode } from "react";

/**
 * Bar fixed to the bottom edge below desktop width. While it is mounted, `data-selection-dock`
 * hides the phone tab bar and lifts the WhatsApp button.
 */
export function BottomDock({ children }: { children: ReactNode }) {
  return (
    <div data-selection-dock className="fixed inset-x-0 bottom-0 z-40 rounded-t-xl bg-primary-500 px-4 py-3 text-primary-50 shadow-pop pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="flex items-center gap-3">{children}</div>
    </div>
  );
}
