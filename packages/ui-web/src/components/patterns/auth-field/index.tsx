import type { ReactNode } from "react";
import { Field } from "../../primitives/field";

export type AuthFieldProps = {
  id: string;
  label: string;
  icon?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function AuthField({ id, label, icon, error, children, className }: AuthFieldProps) {
  return (
    <Field htmlFor={id} label={label} error={error} className={className}>
      <div className="relative flex min-h-control items-center overflow-hidden rounded-md border border-primary-300 bg-wax-input has-[[aria-invalid=true]]:border-danger-500 dark:has-[[aria-invalid=true]]:border-red-300 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring [&>svg]:ms-3.5 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-wax-muted">
        {icon}
        {children}
      </div>
    </Field>
  );
}
