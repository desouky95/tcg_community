"use client";

import { AxiosError } from "@tcg/api-contracts";
import Link from "next/link";
import type { AuthDestination } from "../lib/auth/auth-destination";
import { useAuthRedirect } from "../lib/auth/use-auth-redirect";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { useAuth } from "@tcg/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { LockKeyhole, Mail } from "lucide-react";
import { AuthField } from "@tcg/ui-web/components/patterns/auth-field";
import { AuthInput, AuthPasswordInput } from "@tcg/ui-web/components/patterns/auth-input";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { TextLink } from "@tcg/ui-web/components/primitives/text-link";
import { GoogleSignInButton } from "./GoogleSignInButton";
import styles from "./LoginForm.module.css";

const loginSchema = z.object({
  uid: z.string().min(3, "Username, email or mobile is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(32, "Password must be at most 32 characters"),
});
type LoginFormData = z.infer<typeof loginSchema>;
export function LoginForm({
  destination,
  returnTo,
}: {
  destination: AuthDestination;
  returnTo: string;
}) {
  const { login } = useAuth();
  const redirectAfterAuth = useAuthRedirect();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const onLoginSubmit = async (data: LoginFormData) => {
    try {
      await login.mutateAsync(data);
      toast.success("Welcome back to Next Pull!");
      redirectAfterAuth(destination, returnTo);
    } catch (err: unknown) {
      const message =
        err instanceof AxiosError ? err.response?.data?.error : undefined;
      toast.error(
        typeof message === "string"
          ? message
          : message?.message || "Invalid credentials",
      );
    }
  };

  const loading = login.isPending;
  return (
    <form onSubmit={handleSubmit(onLoginSubmit)} className={styles.form}>
      <GoogleSignInButton destination={destination} returnTo={returnTo} divider="or sign in with your account" />
      <AuthField
        id="login-uid"
        label="Email, username, or mobile"
        icon={<Mail aria-hidden="true" />}
        error={errors.uid?.message}
      >
        <AuthInput
          id="login-uid"
          {...register("uid")}
          type="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          placeholder="hello@nextpull.co"
          invalid={Boolean(errors.uid)}
          aria-invalid={Boolean(errors.uid)}
          aria-describedby={errors.uid ? "login-uid-error" : undefined}
          disabled={loading}
        />
      </AuthField>
      <AuthField
        id="login-password"
        label="Password"
        icon={<LockKeyhole aria-hidden="true" />}
        error={errors.password?.message}
      >
        <AuthPasswordInput
          id="login-password"
          {...register("password")}
          autoComplete="current-password"
          placeholder="••••••••"
          invalid={Boolean(errors.password)}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={
            errors.password ? "login-password-error" : undefined
          }
          disabled={loading}
        />
      </AuthField>

      <div className="text-sm">
        <TextLink asChild><Link href="/forgot-password">Forgot password?</Link></TextLink>
      </div>
      {/* {process.env.NEXT_PUBLIC_APP_URL && (
        <a
          href={new URL(
            "/delete-deactivated",
            process.env.NEXT_PUBLIC_APP_URL,
          ).toString()}
          className="text-sm"
        >
          Delete a deactivated account
        </a>
      )} */}
      <Button tone="primary" type="submit" loading={loading} className="dark:border-primary-200 w-full">
        Sign in
      </Button>
    </form>
  );
}
