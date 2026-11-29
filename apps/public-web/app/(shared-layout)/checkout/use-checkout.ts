"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { HttpTypes } from "@medusajs/types";
import axios from "axios";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { api } from "../../../src/lib/clients/adonis";
import { checkoutReview } from "../../../src/lib/commerce/checkout-review";
import {
  checkoutCart,
  saveContact,
  saveAddress,
  selectShipping,
  selectPayment,
  placeOrder,
  verifiedGuestEmail,
  type CheckoutAddress,
} from "../../../src/lib/commerce/checkout-actions";

export const steps = ["Contact", "Delivery", "Payment", "Review"] as const;
export const stepKeys = ["contact", "delivery", "payment", "review"] as const;

function stepUrl(key: (typeof stepKeys)[number], replace = false) {
  const url = new URL(window.location.href);
  if (url.searchParams.get("step") === key) return;
  url.searchParams.set("step", key);
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

const blank: CheckoutAddress = {
  first_name: "",
  last_name: "",
  address_1: "",
  address_2: "",
  city: "",
  province: "",
  postal_code: "",
  country_code: "",
  phone: "",
};
export const fields: {
  key: keyof CheckoutAddress;
  label: string;
  required?: boolean;
  autoComplete?: string;
}[] = [
  {
    key: "first_name",
    label: "First name",
    required: true,
    autoComplete: "given-name",
  },
  {
    key: "last_name",
    label: "Last name",
    required: true,
    autoComplete: "family-name",
  },
  {
    key: "address_1",
    label: "Address line 1",
    required: true,
    autoComplete: "address-line1",
  },
  { key: "address_2", label: "Address line 2", autoComplete: "address-line2" },
  {
    key: "city",
    label: "City",
    required: true,
    autoComplete: "address-level2",
  },
  {
    key: "province",
    label: "Governorate / region",
    autoComplete: "address-level1",
  },
  { key: "postal_code", label: "Postal code", autoComplete: "postal-code" },
  {
    key: "country_code",
    label: "Country code (e.g. EG)",
    required: true,
    autoComplete: "country",
  },
  { key: "phone", label: "Phone number", required: true, autoComplete: "tel" },
];
export function money(value: number | null | undefined, currency: string) {
  return value == null
    ? "—"
    : new Intl.NumberFormat("en", { style: "currency", currency }).format(
        value,
      );
}
type SavedAddress = CheckoutAddress & { id: string };
type CheckoutForm = {
  email: string;
  code: string;
  address: CheckoutAddress;
  shippingId: string;
  providerId: string;
};

async function syncCheckoutCustomer() {
  await axios.get("/api/commerce/customer");
  const { data: result } = await axios.post<{
    data?: { authenticated?: boolean; available?: boolean; linked?: boolean };
  }>("/api/commerce/customer");
  if (result.data?.authenticated === false) return "guest";
  if (result.data?.available && result.data.linked) return "account";
  throw new Error("Customer link unavailable");
}

function checkoutContactError(error: unknown, fallback: string) {
  const message = axios.isAxiosError<{ error?: unknown }>(error)
    ? error.response?.data?.error
    : undefined;
  return typeof message === "string" ? message : fallback;
}

async function submitGuestCode(action: "request" | "verify", email: string, code?: string) {
  await axios.post(`/api/commerce/customer?guest=${action}`, { email, code });
}

export function useCheckout() {
  const [cart, setCart] = useState<HttpTypes.StoreCart>();
  const [load, setLoad] = useState<
    "loading" | "ready" | "empty" | "error" | "completed"
  >("loading");
  const requestedStep = useSearchParams().get("step");
  const [furthestStep, setFurthestStep] = useState(0);
  const requestedIndex = stepKeys.findIndex((key) => key === requestedStep);
  const step = Math.min(Math.max(requestedIndex, 0), furthestStep);
  const stepKey = stepKeys[step];
  const {
    register,
    control,
    trigger,
    getValues,
    getFieldState,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<CheckoutForm>({
    defaultValues: {
      email: "",
      code: "",
      address: blank,
      shippingId: "",
      providerId: "",
    },
    shouldUnregister: false,
  });
  const email = useWatch({ control, name: "email" });
  const address = useWatch({ control, name: "address" });
  const providerId = useWatch({ control, name: "providerId" });
  const accountEmail = useRef("");
  const cartReady = useRef(false);
  const verifiedEmail = useRef<string | null>(null);
  const restored = useRef(false);
  const confirmedShipping = useRef("");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [shipping, setShipping] = useState<HttpTypes.StoreCartShippingOption[]>(
    [],
  );
  const [providers, setProviders] = useState<HttpTypes.StorePaymentProvider[]>(
    [],
  );
  const [instapay, setInstapay] = useState<{
    instapay_url: string;
    whatsapp_number: string;
  } | null>(null);
  const [instapayHandoff, setInstapayHandoff] = useState<{
    total: number;
    whatsappNumber: string;
  } | null>(null);
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [order, setOrder] = useState<number | string | null>(null);
  const locked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stepTrigger = useRef<HTMLButtonElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("step") === requestedStep)
      stepUrl(stepKey, true);
  }, [requestedStep, stepKey]);

  function setStep(index: number) {
    stepUrl(stepKeys[index]);
  }

  function invalidateAfter(index: number) {
    setFurthestStep((current) => Math.min(current, index));
  }

  function advanceTo(index: number) {
    setFurthestStep(index);
    setStep(index);
  }

  const loadCart = useCallback(async () => {
    setLoad("loading");
    const result = await checkoutCart();
    if (result.kind === "ready") {
      setCart(result.cart);
      cartReady.current = true;
      if (!getFieldState("email").isDirty)
        setValue("email", result.cart.email || accountEmail.current || "");
      if (result.cart.shipping_address) {
        for (const key of Object.keys(blank) as (keyof CheckoutAddress)[]) {
          if (!getFieldState(`address.${key}`).isDirty)
            setValue(`address.${key}`, result.cart.shipping_address[key] ?? "");
        }
      }
      // A guest who verified before reloading keeps Contact unlocked.
      verifiedEmail.current = await verifiedGuestEmail();
      if (verifiedEmail.current && !restored.current) {
        restored.current = true;
        setValue("email", verifiedEmail.current);
        setFurthestStep((current) => Math.max(current, 1));
        stepUrl("delivery", true);
      }
      setLoad("ready");
    } else setLoad(result.kind === "error" ? "error" : result.kind);
  }, [getFieldState, setValue]);
  useEffect(() => {
    void loadCart();
  }, [loadCart]);
  useEffect(() => {
    // Account data is optional; checkout remains usable for guests or if the account service is unavailable.
    void Promise.allSettled([
      api.getProfile({ withParams: false }),
      api.http.get<{ addresses: SavedAddress[] }>(
        "/account/commerce/addresses",
      ),
    ]).then(([profile, addresses]) => {
      const user = profile.status === "fulfilled" ? profile.value.data?.data : undefined;
      setIsSignedIn(Boolean(user));
      if (user) {
        accountEmail.current = user.email ?? "";
        if (
          cartReady.current &&
          accountEmail.current &&
          !getValues("email") &&
          !getFieldState("email").isDirty
        )
          setValue("email", accountEmail.current);
      }
      if (addresses.status === "fulfilled")
        setSavedAddresses(addresses.value.data.addresses ?? []);
    });
  }, [getFieldState, getValues, setValue]);
  useEffect(() => {
    if (initialized.current)
      (order === null ? stepTrigger.current : heading.current)?.focus();
    else initialized.current = true;
  }, [step, order]);

  function editContact() {
    invalidateAfter(0);
    setCodeSent(false);
    setValue("code", "");
    clearErrors("code");
    setError("");
  }

  async function resendCode() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await axios.get("/api/commerce/customer");
      await submitGuestCode("request", getValues("email"));
      setValue("code", "", { shouldValidate: false });
      clearErrors("code");
    } catch (error) {
      console.log("DEBUG::STOREFRONT",{error})
      setError(checkoutContactError(error, "We couldn’t send your code. Try again shortly."));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || uncertain) return;
    if (step < furthestStep) {
      setError("");
      setStep(step + 1);
      return;
    }
    locked.current = true;
    const names =
      step === 0
        ? ["email" as const, ...(codeSent ? ["code" as const] : [])]
        : step === 1
          ? shipping.length
            ? ["shippingId" as const]
            : fields.map(({ key }) => `address.${key}` as const)
          : step === 2
            ? ["providerId" as const]
            : [];
    if (names.length && !(await trigger(names, { shouldFocus: true }))) {
      locked.current = false;
      return;
    }
    setBusy(true);
    setError("");
    try {
      const customer = step === 0 || step === 3 ? await syncCheckoutCustomer() : null;
      if (step === 0 && customer === "guest") {
        const email = getValues("email").trim().toLowerCase();
        if (!codeSent && email === verifiedEmail.current) {
          setValue("email", email);
          advanceTo(1);
          return;
        }
        await submitGuestCode(codeSent ? "verify" : "request", email, codeSent ? getValues("code") : undefined);
        if (!codeSent) {
          setCodeSent(true);
          return;
        }
        const result = await checkoutCart();
        if (result.kind !== "ready") {
          setError("Your cart is temporarily unavailable. Try again shortly.");
          return;
        }
        setCodeSent(false);
        setValue("code", "");
        verifiedEmail.current = email;
        setCart(result.cart);
        setValue("email", email);
        advanceTo(1);
      } else if (step === 0) {
        const result = await saveContact(getValues("email"));
        if (result.kind === "error") setError(result.message);
        else {
          setCart(result.cart);
          advanceTo(1);
        }
      } else if (step === 1 && !shipping.length) {
        const result = await saveAddress(getValues("address"));
        if (result.kind === "error") setError(result.message);
        else {
          setCart(result.cart);
          setShipping(result.options);
          setValue("shippingId", "");
          if (!result.options.length)
            setError(
              "No delivery methods are available for this address. Check the address or contact support.",
            );
        }
      } else if (step === 1) {
        const result = await selectShipping(getValues("shippingId"));
        if (result.kind === "error") setError(result.message);
        else {
          setCart(result.cart);
          setProviders(result.providers);
          setInstapay(result.instapay);
          if (confirmedShipping.current !== getValues("shippingId"))
            setValue("providerId", "");
          confirmedShipping.current = getValues("shippingId");
          advanceTo(2);
        }
      } else if (step === 2) {
        const result = await selectPayment(getValues("providerId"));
        if (result.kind === "error") setError(result.message);
        else {
          setCart(result.cart);
          if (result.instapay) setInstapay(result.instapay);
          advanceTo(3);
        }
      } else if (cart?.total != null && cart.currency_code) {
        const result = await placeOrder(
          cart.total,
          cart.currency_code,
          checkoutReview(cart),
        );
        if (result.kind === "order") setOrder(result.displayId ?? "confirmed");
        else if (result.kind === "changed") {
          setCart(result.cart);
          setShipping([]);
          setValue("shippingId", "");
          setValue("providerId", "");
          setProviders([]);
          confirmedShipping.current = "";
          setFurthestStep(0);
          stepUrl("contact", true);
          setError(
            "Your cart changed. Review the updated order before placing it.",
          );
        } else {
          setError(result.message);
          if (result.kind === "uncertain") setUncertain(true);
        }
      }
    } catch (error) {
      setError(checkoutContactError(error, "Something went wrong. Please try again."));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return {
    cart,
    load,
    step,
    stepKey,
    furthestStep,
    stepTrigger,
    invalidateAfter,
    register,
    errors,
    email,
    isSignedIn,
    codeSent,
    editContact,
    resendCode,
    address,
    savedAddresses,
    shipping,
    providers,
    providerId,
    instapay,
    instapayTotalChange:
      instapayHandoff && cart?.total !== instapayHandoff.total
        ? instapayHandoff
        : null,
    setInstapayHandoff,
    error,
    busy,
    uncertain,
    order,
    heading,
    setValue,
    clearErrors,
    setShipping,
    setProviders,
    setInstapay,
    confirmedShipping,
    setError,
    setStep,
    loadCart,
    submit,
  };
}
