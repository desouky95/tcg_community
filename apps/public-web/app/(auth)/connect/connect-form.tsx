"use client";

import { useState } from "react";
import { Button } from "@tcg/ui-web/components/primitives/button";
import { api } from "../../../src/lib/clients/adonis";

const copy = {
  en: {
    account: "Your Next Pull account",
    limits: "It won’t see your password, orders, addresses or phone number.",
    allow: "Continue",
    deny: "Cancel",
    failed: "We couldn’t finish. Try again.",
  },
  ar: {
    account: "حسابك في Next Pull",
    limits: "لن يرى كلمة المرور أو طلباتك أو عناوينك أو رقم هاتفك.",
    allow: "متابعة",
    deny: "إلغاء",
    failed: "تعذّر إكمال الطلب. حاول مرة أخرى.",
  },
};

export function ConnectForm({
  locale,
  request,
  name,
  email,
}: {
  locale: "en" | "ar";
  request: Record<string, string>;
  name: string;
  email?: string | null;
}) {
  const [pending, setPending] = useState<"allow" | "deny">();
  const [failed, setFailed] = useState(false);
  const labels = copy[locale];

  async function decide(decision: "allow" | "deny") {
    setPending(decision);
    setFailed(false);
    try {
      const { data } = await api.decideOAuthRequest({ ...request, decision });
      // Stay pending: the browser is leaving for Collector Disk.
      window.location.assign(data.redirectTo);
    } catch {
      setFailed(true);
      setPending(undefined);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-1 rounded-lg border border-wax-line p-4">
        <span className="text-xs font-semibold text-wax-muted">{labels.account}</span>
        <strong className="break-words">
          <bdi>{name}</bdi>
        </strong>
        {email && (
          <span dir="ltr" className="break-all text-sm rtl:text-end">
            {email}
          </span>
        )}
      </div>
      <p className="m-0 text-sm text-wax-muted">{labels.limits}</p>
      {failed && (
        <p role="alert" className="m-0 text-sm text-danger-600">
          {labels.failed}
        </p>
      )}
      <Button
        tone="primary"
        type="button"
        className="w-full dark:border-primary-200"
        disabled={Boolean(pending)}
        loading={pending === "allow"}
        onClick={() => void decide("allow")}
      >
        {labels.allow}
      </Button>
      <Button
        variant="outline"
        type="button"
        className="w-full"
        disabled={Boolean(pending)}
        loading={pending === "deny"}
        onClick={() => void decide("deny")}
      >
        {labels.deny}
      </Button>
    </div>
  );
}
