"use client";

import { useState, type ComponentPropsWithRef } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../../../lib/cn";
import { useFieldControl } from "../../../lib/field-context";

type AuthInputProps = ComponentPropsWithRef<"input"> & { invalid?: boolean };

export function AuthInput({ className, invalid, ...props }: AuthInputProps) {
  const control = useFieldControl({ ...props, "aria-invalid": invalid ?? props["aria-invalid"] });
  return (
    <input
      {...control}
      className={cn("min-h-control min-w-0 flex-1 border-0 bg-transparent px-3.5 text-wax-ink outline-none placeholder:text-wax-muted autofill:shadow-[inset_0_0_0_100px_var(--color-wax-input)] autofill:[-webkit-text-fill-color:var(--color-wax-ink)] disabled:opacity-60", className)}
    />
  );
}

/** Password AuthInput with a show/hide eye button; place it inside AuthField. */
export function AuthPasswordInput({
  disabled,
  showLabel = "Show password",
  hideLabel = "Hide password",
  ...props
}: Omit<AuthInputProps, "type"> & { showLabel?: string; hideLabel?: string }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <>
      <AuthInput {...props} disabled={disabled} type={visible ? "text" : "password"} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        disabled={disabled}
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        className="me-1 grid size-11 shrink-0 place-items-center rounded-md text-wax-muted hover:text-wax-ink focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </>
  );
}
