import { Button, Input, Label, Select, Text, Textarea, toast } from "@medusajs/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { ChangeEvent, ReactNode } from "react";
import { sdk } from "../../../lib/client";
import type { Form, Problem, SetForm, TextField } from "../form";

type FieldsProps = { form: Form; set: SetForm; disabled: boolean; problem?: Problem };

const errorOf = ({ problem }: FieldsProps, name: TextField) => (problem?.field === name ? problem.message : undefined);

const textProps = ({ form, set, ...props }: FieldsProps, name: TextField, maxLength: number) => ({
  "aria-describedby": `${name}-note`, "aria-invalid": Boolean(errorOf({ form, set, ...props }, name)),
  id: name, maxLength, value: form[name], onChange: (event: { target: { value: string } }) => set({ [name]: event.target.value }),
});

/** The control inside names its hint or error with `aria-describedby={`${id}-note`}`. */
export const Field = ({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) => (
  <div className="grid gap-1">
    <Label htmlFor={id} size="small" weight="plus">{label}</Label>
    {children}
    <Text id={`${id}-note`} aria-live="polite" size="small" className={`empty:hidden ${error ? "text-ui-fg-error" : "text-ui-fg-subtle"}`}>{error ?? hint}</Text>
  </div>
);

export const HeadlineFields = (props: FieldsProps) => (
  <fieldset disabled={props.disabled} className="grid gap-4 px-6 py-4">
    <Text size="small" className="text-ui-fg-subtle">Only the subject and headline are required. Anything left empty is left out of the email.</Text>
    <Field id="locale" label="Language">
      <Select value={props.form.locale} disabled={props.disabled} onValueChange={(locale) => props.set({ locale: locale as Form["locale"] })}>
        <Select.Trigger id="locale"><Select.Value /></Select.Trigger>
        <Select.Content>
          <Select.Item value="en">English</Select.Item>
          <Select.Item value="ar">Arabic</Select.Item>
        </Select.Content>
      </Select>
    </Field>
    <Field id="subject" error={errorOf(props, "subject")} label="Subject line"><Input dir="auto" {...textProps(props, "subject", 200)} /></Field>
    <Field id="preview" label="Inbox preview" hint="The line shown after the subject. Uses the intro when empty."><Input dir="auto" {...textProps(props, "preview", 200)} /></Field>
    <Field id="heading" error={errorOf(props, "heading")} label="Headline"><Input dir="auto" {...textProps(props, "heading", 120)} /></Field>
    <Field id="intro" label="Intro"><Textarea dir="auto" rows={2} {...textProps(props, "intro", 500)} /></Field>
  </fieldset>
);

// Promotions a customer can type in right now.
const loadCodes = async () => {
  const { promotions } = await sdk.admin.promotion.list({ limit: 200, fields: "id,code,status,is_automatic" });
  return promotions.filter(({ status, is_automatic }) => status === "active" && !is_automatic).map(({ code }) => code!);
};

function PromoSelect({ form, set, disabled }: FieldsProps) {
  const { data = [], error } = useQuery({ queryKey: ["broadcast-promotions"], queryFn: loadCodes });
  // A saved code stays visible after its promotion ends; the preview explains why it can't be sent.
  const codes = [...new Set([form.promoCode, ...data])].filter(Boolean);
  return (
    <Field id="promoCode" label="Promo code" hint={error ? error.message : "Active promotions that customers enter at checkout."}>
      <Select key={form.promoCode} value={form.promoCode || undefined} disabled={disabled} onValueChange={(promoCode) => set({ promoCode })}>
        <Select.Trigger id="promoCode" aria-describedby="promoCode-note"><Select.Value placeholder="No promo code" /></Select.Trigger>
        <Select.Content>{codes.map((code) => <Select.Item key={code} value={code}>{code}</Select.Item>)}</Select.Content>
      </Select>
    </Field>
  );
}

export const PromoFields = (props: FieldsProps) => (
  <fieldset disabled={props.disabled} className="grid gap-4 px-6 py-4">
    <PromoSelect {...props} />
    {props.form.promoCode && (
      <>
        <Field id="promoDetails" label="What the code gives" hint="For example: 20% off everything until 31 January."><Input dir="auto" {...textProps(props, "promoDetails", 200)} /></Field>
        <div>
          <Button type="button" size="small" variant="secondary" onClick={() => props.set({ promoCode: "", promoDetails: "" })}>Remove code</Button>
        </div>
      </>
    )}
  </fieldset>
);

function ImageUpload({ set }: { set: SetForm }) {
  const upload = useMutation({
    mutationFn: async (file: File) => (await sdk.admin.upload.create({ files: [file] })).files[0].url,
    onSuccess: (imageUrl) => set({ imageUrl }),
    onError: (error) => toast.error(error.message),
  });
  const choose = ({ target }: ChangeEvent<HTMLInputElement>) => {
    if (target.files?.[0]) upload.mutate(target.files[0]);
  };
  return <Input id="image" aria-describedby="image-note" type="file" accept="image/jpeg,image/png" disabled={upload.isPending} onChange={choose} />;
}

const ImageFields = (props: FieldsProps) => (props.form.imageUrl ? (
  <>
    <div className="flex items-center gap-3">
      <img src={props.form.imageUrl} alt="" className="h-16 w-16 rounded object-contain" />
      <Button type="button" size="small" variant="secondary" onClick={() => props.set({ imageUrl: "", imageAlt: "" })}>Remove image</Button>
    </div>
    <Field id="imageAlt" label="Image description" hint="Read aloud, and shown when images are blocked."><Input dir="auto" {...textProps(props, "imageAlt", 200)} /></Field>
  </>
) : (
  <Field id="image" label="Main image" hint="JPG or PNG. Shown beside the headline."><ImageUpload set={props.set} /></Field>
));

export const DetailFields = ({ onChooseProducts, ...props }: FieldsProps & { onChooseProducts: () => void }) => (
  <fieldset disabled={props.disabled} className="grid gap-4 px-6 py-4">
    <div className="grid gap-4 md:grid-cols-2">
      <Field id="actionLabel" error={errorOf(props, "actionLabel")} label="Button label"><Input dir="auto" {...textProps(props, "actionLabel", 40)} /></Field>
      <Field id="actionUrl" error={errorOf(props, "actionUrl")} label="Button link"><Input type="url" placeholder="https://" {...textProps(props, "actionUrl", 2000)} /></Field>
    </div>
    <ImageFields {...props} />
    <Field id="message" label="Message" hint="Start a new line for a new paragraph."><Textarea dir="auto" rows={4} {...textProps(props, "message", 5000)} /></Field>
    <div className="flex items-center justify-between gap-3">
      <Text size="small" leading="compact" weight="plus">Products: {props.form.productIds.length}</Text>
      <Button type="button" size="small" variant="secondary" onClick={onChooseProducts}>Choose products</Button>
    </div>
  </fieldset>
);
