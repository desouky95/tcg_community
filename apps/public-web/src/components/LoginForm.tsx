"use client";

import { AxiosError } from "@tcg/api-contracts";
import type { AuthDestination } from "../lib/auth/auth-destination";
import { useAuthRedirect } from "../lib/auth/use-auth-redirect";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { useAuth } from "@tcg/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { LockKeyhole, Mail } from "lucide-react";
import { AuthField, AuthInput, Button } from "@tcg/ui-web";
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
  socialError,
}: {
  destination: AuthDestination;
  returnTo: string;
  socialError: boolean;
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
      {socialError && (
        <p role="alert" className="m-0 text-sm text-danger-600 dark:text-red-300">
          Social sign-in could not be completed. Please try again or sign in
          with your password.
        </p>
      )}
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
        <AuthInput
          id="login-password"
          {...register("password")}
          type="password"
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

      {/* <div className="flex flex-wrap justify-between gap-3 text-sm">
        {process.env.NEXT_PUBLIC_APP_URL && (
          <a
            href={new URL(
              "/forgot-password",
              process.env.NEXT_PUBLIC_APP_URL,
            ).toString()}
          >
            Forgot password?
          </a>
        )}
      </div> */}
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
