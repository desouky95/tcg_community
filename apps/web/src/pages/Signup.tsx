import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../hooks/useAuth";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useUsernameAvailability } from "@tcg/react-query";
import { LockKeyhole, Mail, MapPin, UserRound } from "lucide-react";
import { AxiosError } from "axios";
import { PhoneNumber } from "../components/common/PhoneNumber";
import { isValidPhoneNumber } from "libphonenumber-js";
import { EGYPT_GOVERNORATES } from "../lib/constants";
import { useTranslation } from "react-i18next";
import AuthShell from "../components/AuthShell";
import type { ReactNode } from "react";
import { AuthField, AuthInput, AuthSelect, Button, SignupUsernameField, SocialAuthButton } from "@tcg/ui-web";

const signupSchema = z.object({
  fullName: z.string().min(3, "Full name must be at least 3 characters").max(255, "Full name is too long"),
  username: z.string().min(3, "Username must be at least 3 characters").max(50, "Username is too long").regex(/^[a-zA-Z0-9_]+$/, "Only alphanumeric and underscore allowed"),
  email: z.string().email("Enter a valid email address").max(254, "Email is too long"),
  mobile: z.string().refine((value) => isValidPhoneNumber(value, { defaultCallingCode: "20", defaultCountry: "EG" }), "Please enter a valid phone number").transform((value) => value.replace(/\s/g, "")),
  password: z.string().min(8, "Password must be at least 8 characters").max(32, "Password must be at most 32 characters"),
  passwordConfirmation: z.string().min(8, "Please confirm your password").max(32, "Password must be at most 32 characters"),
  governorate: z.enum(EGYPT_GOVERNORATES, { message: "Please select a valid governorate" }),
}).refine((data) => data.password === data.passwordConfirmation, { message: "Passwords don't match", path: ["passwordConfirmation"] });
type SignupFormData = z.infer<typeof signupSchema>;

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signup } = useAuth();
  const { t } = useTranslation();
  const { control, register, handleSubmit, setError, clearErrors, formState: { errors } } = useForm<SignupFormData>({ resolver: zodResolver(signupSchema), mode: "onBlur" });
  const username = useWatch({ control, name: "username", defaultValue: "" });
  const availability = useUsernameAvailability(username);
  const onSubmit = async (data: SignupFormData) => {
    clearErrors("root");
    try {
      await signup.mutateAsync(data);
      navigate("/login");
    } catch (error: unknown) {
      const body = error instanceof AxiosError ? error.response?.data?.error : undefined;
      const fields = ["fullName", "username", "email", "mobile", "password", "passwordConfirmation", "governorate"] as const;
      const details = typeof body === "object" && Array.isArray(body?.details) ? body.details : [];
      let mapped = false;
      for (const detail of details) {
        if (fields.includes(detail.field) && typeof detail.message === "string") {
          setError(detail.field, { type: "server", message: detail.message });
          mapped = true;
        }
      }
      if (!mapped) setError("root", { message: "Registration could not be completed. Please try again." });
    }
  };
  const field = (name: keyof SignupFormData, label: string, icon: ReactNode, input: ReactNode) => (
    <AuthField
      id={`signup-${name}`}
      label={label}
      icon={icon}
      error={errors[name]?.message as string | undefined}
    >
      {input}
    </AuthField>
  );
  const googleUrl = new URL("/signup", import.meta.env.VITE_PUBLIC_WEB_URL ?? "http://localhost:3000");
  googleUrl.searchParams.set("destination", "collector");
  googleUrl.searchParams.set("returnTo", searchParams.get("returnTo") || "/dashboard");
  return (
    <AuthShell eyebrow="Join the club / 01" title={<>Make room for <em>more.</em></>} description="Build your collector profile, find your people, and give every card a place in the story." asideTitle="Collection starts with a first pull." asideDescription="Bring your binder online and make every swap, want, and discovery count." asideItems={["A profile made for collecting", "Local context, global community", "Mobile verification for trust"]} footer={<>Already have a vault? <Link to="/login" className="font-mono text-utility uppercase text-wax-red hover:underline focus-ring">Sign in</Link></>}>
      <div className="grid pb-5">
        {/* Google sign-in runs on the storefront (Google Identity Services), then returns here. */}
        <SocialAuthButton provider="google" href={googleUrl.toString()} />
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 ">
        <div className="grid gap-5 sm:grid-cols-2">
          {field("fullName", "Full name", <UserRound aria-hidden="true" />, <AuthInput id="signup-fullName" {...register("fullName")} type="text" autoComplete="name" placeholder="Your name" invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? "signup-fullName-error" : undefined} disabled={signup.isPending} />)}
          <SignupUsernameField
            {...register("username")}
            placeholder="collector_01"
            error={errors.username?.message}
            availability={availability}
            disabled={signup.isPending}
          />
          {field("email", "Email", <Mail aria-hidden="true" />, <AuthInput id="signup-email" {...register("email")} type="email" autoComplete="email" placeholder="hello@nextpull.co" invalid={Boolean(errors.email)} aria-describedby={errors.email ? "signup-email-error" : undefined} disabled={signup.isPending} />)}
          <div className="grid gap-2"><label htmlFor="signup-mobile" className="text-xs font-extrabold text-wax-ink">Mobile / WhatsApp</label><PhoneNumber register={register} errors={errors.mobile} name="mobile" id="signup-mobile" autoComplete="tel" aria-invalid={Boolean(errors.mobile)} aria-describedby={errors.mobile ? "signup-mobile-error" : undefined} disabled={signup.isPending} className="focus-ring min-h-control w-full rounded-md border border-wax-line bg-wax-input px-10 text-wax-ink placeholder:text-wax-muted aria-invalid:border-danger-500" />{errors.mobile && <p id="signup-mobile-error" className="m-0 text-xs font-semibold text-danger-600" role="alert">{errors.mobile.message}</p>}</div>
          {field("password", "Password", <LockKeyhole aria-hidden="true" />, <AuthInput id="signup-password" {...register("password")} type="password" autoComplete="new-password" placeholder="••••••••" invalid={Boolean(errors.password)} aria-describedby={errors.password ? "signup-password-error" : undefined} disabled={signup.isPending} />)}
          {field("passwordConfirmation", "Confirm password", <LockKeyhole aria-hidden="true" />, <AuthInput id="signup-passwordConfirmation" {...register("passwordConfirmation")} type="password" autoComplete="new-password" placeholder="••••••••" invalid={Boolean(errors.passwordConfirmation)} aria-describedby={errors.passwordConfirmation ? "signup-passwordConfirmation-error" : undefined} disabled={signup.isPending} />)}
          <AuthField id="signup-governorate" label={t("common.region")} icon={<MapPin aria-hidden="true" />} error={errors.governorate?.message} className="sm:col-span-2"><AuthSelect id="signup-governorate" {...register("governorate")} invalid={Boolean(errors.governorate)} aria-describedby={errors.governorate ? "signup-governorate-error" : undefined} disabled={signup.isPending}><option value="">Select your governorate</option>{EGYPT_GOVERNORATES.map((gov) => <option key={gov} value={gov}>{t(`common.governorates.${gov}`)}</option>)}</AuthSelect></AuthField>
        </div>
        {errors.root && <p role="alert" className="text-sm text-danger-600">{errors.root.message}</p>}
        <Button type="submit" loading={signup.isPending} disabled={signup.isPending} className="w-full">Create my profile</Button>
      </form>
    </AuthShell>
  );
}
