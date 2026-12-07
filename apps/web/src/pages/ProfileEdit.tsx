import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  Button,
  Field,
  Input,
  Label,
  PageHeading,
  Select,
  Skeleton,
  Surface,
  Switch,
} from "@tcg/ui-web";
import Layout from "../components/Layout";
import { EGYPT_GOVERNORATES } from "../lib/constants";
import { useProfile, useUpdateProfile } from "../hooks/useUsers";

// Same national-number shape the API's `mobile({ locale: ['ar-EG'] })` rule accepts.
const EG_MOBILE = /^(?:\+?20|0)?1[0125]\d{8}$/;

// Messages are translation keys, resolved at render so Arabic users get Arabic errors.
const profileSchema = z.object({
  fullName: z.string().trim().min(3, "profile.form.errors.full_name_min"),
  email: z.string().trim().email("profile.form.errors.email_invalid"),
  mobile: z
    .string()
    .transform((value) => value.replace(/[\s()-]/g, ""))
    .refine((value) => !value || EG_MOBILE.test(value), "profile.form.errors.phone_invalid"),
  governorate: z.enum(EGYPT_GOVERNORATES).or(z.literal("")),
  notReadyForSwap: z.boolean(),
});

type ProfileFormInput = z.input<typeof profileSchema>;
type ProfileFormData = z.output<typeof profileSchema>;
type ApiFieldError = { field?: string; code?: string };

const fieldNames = ["fullName", "email", "mobile", "governorate"] as const;
const isFieldName = (field?: string): field is (typeof fieldNames)[number] =>
  fieldNames.includes(field as (typeof fieldNames)[number]);

export default function ProfileEdit() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const profile = useProfile();
  const updateProfile = useUpdateProfile();
  const user = profile.data?.data;
  const governorate =
    EGYPT_GOVERNORATES.find((value) => value === user?.governorate) ?? "";

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<ProfileFormInput, unknown, ProfileFormData>({
    resolver: zodResolver(profileSchema),
    values: {
      fullName: user?.fullName ?? "",
      email: user?.email ?? "",
      mobile: user?.mobile ?? "",
      governorate,
      notReadyForSwap: Boolean(user?.notReadyForSwap),
    },
  });

  const onSubmit = async (data: ProfileFormData) => {
    // Send only edited fields: re-sending an untouched email or mobile re-runs uniqueness checks.
    const changes = Object.fromEntries(
      Object.entries(data).filter(
        ([key, value]) => dirtyFields[key as keyof ProfileFormData] && value !== "",
      ),
    ) as Partial<ProfileFormData>;
    if (!Object.keys(changes).length) return;
    try {
      const response = await updateProfile.mutateAsync(changes);
      toast.success(t("profile.form.saved"));
      if (user?.isVerified && !response.data.user.isVerified)
        toast(t("profile.form.mobile_unverified"));
      navigate("/profile");
    } catch (error) {
      const details: ApiFieldError[] = isAxiosError(error)
        ? (error.response?.data?.error?.details ?? [])
        : [];
      const fieldErrors = details.filter((detail) => isFieldName(detail.field));
      for (const { field, code } of fieldErrors) {
        if (!isFieldName(field)) continue;
        const taken = code?.includes("unique") && (field === "email" || field === "mobile");
        setError(
          field,
          { message: taken ? `profile.form.errors.taken_${field}` : "profile.form.errors.invalid" },
          { shouldFocus: true },
        );
      }
      if (!fieldErrors.length) toast.error(t("profile.form.save_error"));
    }
  };

  const errorText = (message?: string) => (message ? t(message) : undefined);

  return (
    <Layout>
      <div className="wax-workspace-view mx-auto w-full max-w-3xl">
        <Button asChild variant="ghost" size="sm" className="-ms-3 mb-4">
          <Link to="/profile">
            <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
            {t("common.back")}
          </Link>
        </Button>
        <PageHeading
          title={t("profile.edit")}
          description={t("profile.form.description")}
          size="3xl"
        />

        <Surface className="mt-8 rounded-lg p-5 sm:p-8">
          {profile.isPending ? (
            <div role="status" className="grid gap-6 md:grid-cols-2">
              <span className="sr-only">{t("profile.loading")}</span>
              {fieldNames.map((name) => (
                <Skeleton key={name} className="h-[4.75rem] w-full" />
              ))}
            </div>
          ) : profile.isError ? (
            <div className="flex flex-wrap items-center gap-3">
              <p role="alert" className="text-sm text-status-danger-fg">
                {t("profile.form.load_error")}
              </p>
              <Button variant="outline" size="sm" onClick={() => void profile.refetch()}>
                {t("profile.form.retry")}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <fieldset
                disabled={updateProfile.isPending}
                className="grid gap-x-8 gap-y-6 md:grid-cols-2"
              >
                <Field
                  label={t("profile.full_name")}
                  htmlFor="profile-full-name"
                  error={errorText(errors.fullName?.message)}
                >
                  <Input
                    {...register("fullName")}
                    autoComplete="name"
                    placeholder={t("profile.form.full_name_placeholder")}
                  />
                </Field>

                <Field
                  label={t("profile.email")}
                  htmlFor="profile-email"
                  hint={t("profile.form.private_hint")}
                  error={errorText(errors.email?.message)}
                >
                  <Input
                    {...register("email")}
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    placeholder="name@example.com"
                  />
                </Field>

                <Field
                  label={t("profile.phone")}
                  htmlFor="profile-mobile"
                  hint={t("profile.form.phone_hint")}
                  error={errorText(errors.mobile?.message)}
                >
                  <Input
                    {...register("mobile")}
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="010 1234 5678"
                  />
                </Field>

                <Field
                  label={t("common.region")}
                  htmlFor="profile-governorate"
                  error={errorText(errors.governorate?.message)}
                >
                  <Controller
                    control={control}
                    name="governorate"
                    render={({ field }) => (
                      <Select.Root
                        value={field.value || undefined}
                        onValueChange={field.onChange}
                        disabled={updateProfile.isPending}
                      >
                        <Select.Trigger
                          id="profile-governorate"
                          ref={field.ref}
                          onBlur={field.onBlur}
                          aria-invalid={Boolean(errors.governorate) || undefined}
                          className="min-w-0"
                        >
                          <Select.Value placeholder={t("profile.form.region_placeholder")} />
                        </Select.Trigger>
                        <Select.Content side="bottom">
                          {EGYPT_GOVERNORATES.map((gov) => (
                            <Select.Item key={gov} value={gov}>
                              {t(`common.governorates.${gov}`)}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select.Root>
                    )}
                  />
                </Field>

                <div className="flex items-center justify-between gap-6 border-t border-wax-line pt-6 md:col-span-2">
                  <div>
                    <Label htmlFor="profile-swap" className="font-bold text-wax-ink">
                      {t("profile.swap_status")}
                    </Label>
                    <p id="profile-swap-hint" className="mt-1 text-sm text-wax-muted">
                      {t("profile.swap_hint")}
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="notReadyForSwap"
                    render={({ field }) => (
                      <Switch
                        id="profile-swap"
                        ref={field.ref}
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        aria-describedby="profile-swap-hint"
                      />
                    )}
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-wax-line pt-6 sm:flex-row sm:justify-end md:col-span-2">
                  <Button asChild variant="outline">
                    <Link to="/profile">{t("profile.form.cancel")}</Link>
                  </Button>
                  <Button
                    type="submit"
                    tone="primary"
                    disabled={!isDirty}
                    aria-busy={updateProfile.isPending}
                  >
                    {updateProfile.isPending ? t("profile.form.saving") : t("profile.form.save")}
                  </Button>
                </div>
              </fieldset>
            </form>
          )}
        </Surface>
      </div>
    </Layout>
  );
}
