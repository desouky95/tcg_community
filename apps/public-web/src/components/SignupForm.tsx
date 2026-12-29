"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "@tcg/api-contracts";
import { useAuth, useUsernameAvailability } from "@tcg/react-query";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput, AuthPasswordInput } from "@tcg/ui-web/components/patterns/auth-input";
import { AuthSelect } from "@tcg/ui-web/components/patterns/auth-select";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { SignupUsernameField } from "@tcg/ui-web/components/patterns/signup-username-field";
import { LegalLinks } from "./legal-links";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { authQuery, type AuthDestination } from "../lib/auth/auth-destination";

const governorates = [
  "Cairo",
  "Alexandria",
  "Giza",
  "Dakahlia",
  "Red Sea",
  "Beheira",
  "Fayoum",
  "Gharbia",
  "Ismailia",
  "Monufia",
  "Minya",
  "Qalyubia",
  "New Valley",
  "Sharqia",
  "Suez",
  "Aswan",
  "Assiut",
  "Beni Suef",
  "Port Said",
  "Damietta",
  "South Sinai",
  "Kafr El Sheikh",
  "Matrouh",
  "Luxor",
  "Qena",
  "Sohag",
  "North Sinai",
];

export function SignupForm({
  destination,
  returnTo,
  locale,
}: {
  destination: AuthDestination;
  returnTo: string;
  locale: "en" | "ar";
}) {
  const { signup } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const availability = useUsernameAvailability(username);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const values = new FormData(event.currentTarget);
    const data = Object.fromEntries(values.entries()) as Record<string, string>;
    data.mobile = data.mobile?.replace(/\s/g, "") ?? "";
    if (data.password !== data.passwordConfirmation) {
      setError("Passwords don't match.");
      return;
    }
    try {
      const result = await signup.mutateAsync({
        fullName: data.fullName!,
        username: data.username!,
        email: data.email!,
        mobile: data.mobile!,
        password: data.password!,
        passwordConfirmation: data.passwordConfirmation!,
        governorate: data.governorate!,
        locale,
      });
      const query = authQuery(destination, returnTo);
      const status = result?.data?.emailVerification;
      router.push(status ? `/verify-email?${query}&status=${status}` : `/login?${query}`);
    } catch (cause) {
      const body =
        cause instanceof AxiosError ? cause.response?.data?.error : undefined;
      const details =
        typeof body === "object" && Array.isArray(body?.details)
          ? body.details
          : [];
      setError(
        details
          .map((item: { message?: string }) => item.message)
          .filter(Boolean)
          .join(" ") ||
          (typeof body === "string" ? body : body?.message) ||
          "Registration could not be completed. Please check your details and try again.",
      );
    }
  }
  return (
    <>
      <form onSubmit={submit} className="grid gap-5">
        <GoogleSignInButton destination={destination} returnTo={returnTo} divider="or sign up with your email" />
        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField id="signup-name" label="Full name">
            <AuthInput
              id="signup-name"
              name="fullName"
              autoComplete="name"
              required
              minLength={3}
              maxLength={255}
            />
          </AuthField>
          <SignupUsernameField
            name="username"
            value={username}
            onChange={(event) => setUsername(event.currentTarget.value)}
            availability={availability}
          />
          <AuthField id="signup-email" label="Email">
            <AuthInput
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </AuthField>
          <AuthField id="signup-mobile" label="Mobile / WhatsApp">
            <AuthInput
              id="signup-mobile"
              name="mobile"
              type="tel"
              autoComplete="tel"
              placeholder="+20 100 000 0000"
              required
              maxLength={20}
            />
          </AuthField>
          <AuthField id="signup-password" label="Password">
            <AuthPasswordInput
              id="signup-password"
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={32}
            />
          </AuthField>
          <AuthField id="signup-confirm" label="Confirm password">
            <AuthPasswordInput
              id="signup-confirm"
              name="passwordConfirmation"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={32}
            />
          </AuthField>
          <AuthField
            id="signup-region"
            label="Region"
            className="sm:col-span-2"
          >
            <AuthSelect
              id="signup-region"
              name="governorate"
              required
              defaultValue=""
            >
              <option value="">Select your governorate</option>
              {governorates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </AuthSelect>
          </AuthField>
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm text-danger-600">
            {error}
          </p>
        )}
        <LegalLinks slugs={["terms-and-conditions", "privacy-policy"]} className="flex flex-wrap gap-4 text-sm" />
        <Button
          tone="primary"
          type="submit"
          loading={signup.isPending}
          disabled={signup.isPending}
          className="dark:border-primary-200 w-full"
        >
          Create my profile
        </Button>
      </form>
    </>
  );
}
