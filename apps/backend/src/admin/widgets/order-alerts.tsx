import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Button, Container, Text, toast } from "@medusajs/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import { getMessaging, getToken } from "firebase/messaging";
import { useEffect, useState } from "react";
import { sdk } from "../lib/client";

type WebConfig = FirebaseOptions & { vapidKey: string };

const TOKEN_KEY = "next-pull-order-alerts-token";
const APP_NAME = "next-pull-order-alerts";
// shortcut: assumes the admin is served by the backend at the default /app path; change both if admin.path or VITE_BACKEND_URL moves it.
const WORKER_URL = "/admin-push/sw";
const WORKER_SCOPE = "/app/";

const supported = typeof window !== "undefined"
  && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function deviceToken({ vapidKey, ...options }: WebConfig) {
  const app = getApps().find(({ name }) => name === APP_NAME) ?? initializeApp(options, APP_NAME);
  const serviceWorkerRegistration = await navigator.serviceWorker.register(WORKER_URL, { scope: WORKER_SCOPE });
  return getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration });
}

const hints = {
  unsupported: "This browser can't receive push notifications. On iPhone, alerts are not available yet.",
  loading: "Loading…",
  unconfigured: "Push notifications are not configured on the server.",
  blocked: "Notifications are blocked for this site in the browser settings.",
  on: "This device gets a notification for every new order.",
  off: "Get a notification on this device for every new order.",
};

function alertState(webConfig: WebConfig | null | undefined, loading: boolean, token: string | null): keyof typeof hints {
  if (!supported) return "unsupported";
  if (loading) return "loading";
  if (!webConfig) return "unconfigured";
  if (Notification.permission === "denied") return "blocked";
  return token && Notification.permission === "granted" ? "on" : "off";
}

const register = (token: string) =>
  sdk.client.fetch("/admin/push-devices", { method: "POST", body: { token } });

const OrderAlertsWidget = () => {
  const [token, setToken] = useState(() => (supported ? localStorage.getItem(TOKEN_KEY) : null));
  const config = useQuery({
    queryKey: ["admin-push-config"],
    queryFn: () => sdk.client.fetch<{ web_config: WebConfig | null }>("/admin/push-devices"),
  });
  const webConfig = config.data?.web_config;

  // Tokens rotate, and another admin may have signed in here: re-register on every visit.
  useEffect(() => {
    if (!webConfig || !token || Notification.permission !== "granted") return;
    deviceToken(webConfig)
      .then(async (current) => {
        await register(current);
        localStorage.setItem(TOKEN_KEY, current);
        setToken(current);
      })
      .catch(() => undefined);
    // Runs once per loaded config; `token` is left out because this effect is what refreshes it.
  }, [webConfig]);

  const enable = useMutation({
    mutationFn: async () => {
      if (await Notification.requestPermission() !== "granted") {
        throw new Error("Allow notifications for this site in the browser settings.");
      }
      const current = await deviceToken(webConfig!);
      await register(current);
      return current;
    },
    onSuccess: (current) => {
      localStorage.setItem(TOKEN_KEY, current);
      setToken(current);
      toast.success("Order alerts are on for this device");
    },
    onError: (error) => toast.error(error.message || "Could not turn on order alerts"),
  });

  const disable = useMutation({
    mutationFn: async () => {
      await sdk.client.fetch("/admin/push-devices", { method: "DELETE", body: { token } });
      // Unregistering drops the push subscription, so this browser stops receiving.
      await (await navigator.serviceWorker.getRegistration(WORKER_SCOPE))?.unregister();
    },
    onSuccess: () => {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      toast.success("Order alerts are off for this device");
    },
    onError: (error) => toast.error(error.message || "Could not turn off order alerts"),
  });

  const state = alertState(webConfig, config.isLoading, token);
  const on = state === "on";

  return (
    <Container className="flex items-center justify-between gap-3 px-6 py-4">
      <div>
        <Text size="small" leading="compact" weight="plus">Order alerts</Text>
        <Text size="small" leading="compact" className="text-ui-fg-subtle">{hints[state]}</Text>
      </div>
      {(on || state === "off") && (
        <Button
          size="small"
          variant="secondary"
          isLoading={enable.isPending || disable.isPending}
          disabled={enable.isPending || disable.isPending}
          onClick={() => (on ? disable.mutate() : enable.mutate())}
        >
          {on ? "Turn off" : "Turn on"}
        </Button>
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({ zone: "order.list.before" });

export default OrderAlertsWidget;
