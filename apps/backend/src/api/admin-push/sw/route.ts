import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

// Plain Push API worker: FCM data messages arrive as `{ data: { title, body, url } }`.
const script = `
self.addEventListener("push", (event) => {
  const { title, body, url } = event.data?.json()?.data ?? {};
  if (!title) return;
  event.waitUntil(self.registration.showNotification(title, { body, tag: url, data: { url } }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url;
  if (typeof url === "string" && url.startsWith("/app/")) event.waitUntil(self.clients.openWindow(url));
});
`;

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res
    .set({
      "Content-Type": "text/javascript; charset=utf-8",
      "Service-Worker-Allowed": "/app/",
      "Cache-Control": "no-cache",
    })
    .send(script);
}
