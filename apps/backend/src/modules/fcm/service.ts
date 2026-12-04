import type { ProviderSendNotificationDTO } from "@medusajs/framework/types";
import { AbstractNotificationProviderService, MedusaError } from "@medusajs/framework/utils";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

type Options = { serviceAccount: string };

const APP_NAME = "next-pull-fcm";

export default class FcmNotificationProvider extends AbstractNotificationProviderService {
  static identifier = "next-pull-fcm";
  private readonly app: App;

  constructor(_container: unknown, options: Options) {
    super();
    // Dev hot reload re-instantiates providers; firebase-admin rejects duplicate app names.
    this.app = getApps().some(({ name }) => name === APP_NAME)
      ? getApp(APP_NAME)
      : initializeApp({ credential: cert(JSON.parse(options.serviceAccount)) }, APP_NAME);
  }

  // fallow-ignore-next-line unused-class-member -- the Notification Module calls send() on its providers.
  async send(notification: ProviderSendNotificationDTO) {
    const data = Object.fromEntries(
      Object.entries(notification.data ?? {}).map(([key, value]) => [key, String(value)]),
    );
    if (!data.title) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Push notification title is missing");
    try {
      const id = await getMessaging(this.app).send({
        token: notification.to,
        data,
        android: { priority: "high" },
        webpush: { headers: { Urgency: "high", TTL: "86400" } },
      });
      return { id };
    } catch (error) {
      // The code reaches the subscriber through the module's error message; it prunes dead tokens.
      const code = (error as { code?: string }).code ?? "unknown";
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `FCM send failed (${code})`);
    }
  }
}
