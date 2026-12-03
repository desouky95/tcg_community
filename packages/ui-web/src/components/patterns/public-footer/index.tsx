import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../../lib/cn";

export function PublicFooter({
  className,
  legalLinks,
  navigationLinks,
  orderHelp,
  socialLinks,
  ...props
}: ComponentPropsWithoutRef<"footer"> & {
  legalLinks?: React.ReactNode;
  navigationLinks?: React.ReactNode;
  orderHelp?: React.ReactNode;
  socialLinks?: React.ReactNode;
}) {
  const arabic = props.dir === "rtl";

  return (
    <footer
      {...props}
      className={cn(
        "bg-(--wax-navy) text-sm text-wax-paper",
        className,
      )}
    >
      {orderHelp}
      <div className="px-gutter py-8 sm:py-10">
        <div className="mx-auto max-w-360">
          <div className="grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
            <div className="flex flex-col items-start gap-4">
              <img src="/brand/next-pull-logo-white.svg" alt="Next Pull" className="h-auto w-40 shrink-0 sm:w-48" />
              <p className="font-display text-base font-semibold leading-snug text-wax-gold sm:text-lg">
                {arabic ? "لكل بطاقة خطوة تالية" : "Every Card has a next move"}
              </p>
            </div>
            {navigationLinks && (
              <div className="min-w-0 [&_a]:rounded-sm [&_a]:text-wax-paper [&_a]:underline-offset-4 [&_a:hover]:text-wax-gold [&_a:hover]:underline [&_a:focus-visible]:text-wax-gold [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-wax-gold">
                {navigationLinks}
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 border-t border-wax-paper/20 pt-2 [&_a]:text-wax-paper [&_a:hover]:text-wax-gold [&_a:focus-visible]:text-wax-gold">
            {legalLinks}
            <div className="flex flex-wrap items-center gap-x-6">
              <span className="py-2 text-xs leading-relaxed text-wax-paper/80">© 2026 · {arabic ? "مصر أولًا، ولهواة الجمع في كل مكان." : "Egypt first, collectors everywhere."}</span>
              {socialLinks}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
