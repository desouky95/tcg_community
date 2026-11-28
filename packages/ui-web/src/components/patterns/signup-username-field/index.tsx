import { CircleCheck, CircleX } from "lucide-react";
import type { ComponentProps } from "react";
import { AuthField } from "../auth-field";
import { AuthInput } from "../auth-input";

type SignupUsernameFieldProps = ComponentProps<typeof AuthInput> & {
  availability?: "available" | "taken" | "unverified";
  error?: string;
};

export function SignupUsernameField({ availability, error, ...input }: SignupUsernameFieldProps) {
  const showAvailability = !error && (availability === "available" || availability === "taken");
  const AvailabilityIcon = availability === "available" ? CircleCheck : CircleX;

  return (
    <div>
      <AuthField id="signup-username" label="Username" error={error}>
        <AuthInput
          {...input}
          id="signup-username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={50}
          pattern="[a-zA-Z0-9_]+"
          invalid={Boolean(error) || availability === "taken"}
          aria-describedby={error ? "signup-username-error" : "signup-username-status"}
        />
        {showAvailability && (
          <span
            aria-hidden="true"
            className={availability === "available" ? "me-3.5 shrink-0 text-success-600" : "me-3.5 shrink-0 text-danger-600"}
          >
            <AvailabilityIcon className="size-4" />
          </span>
        )}
      </AuthField>
      <div id="signup-username-status" role="status" className="sr-only">
        {!error && availability === "available" && "Username available"}
        {!error && availability === "taken" && "Username already taken"}
        {!error && availability === "unverified" && "Could not check username. You can still submit."}
      </div>
    </div>
  );
}
