import type { ProviderSendNotificationDTO } from "@medusajs/framework/types";
import { AbstractNotificationProviderService } from "@medusajs/framework/utils";
import { Resend } from "resend";

type Options = { apiKey: string; from: string };

export default class ResendNotificationProvider extends AbstractNotificationProviderService {
  static identifier = "next-pull-resend";
  private readonly resend: Resend;
  private readonly from: string;

  constructor(_container: unknown, options: Options) {
    super();
    this.resend = new Resend(options.apiKey);
    this.from = options.from;
  }

  async send(notification: ProviderSendNotificationDTO) {
    const { subject, html, text } = notification.content ?? {};
    if (!subject || !html || !text) throw new Error("Order email content is incomplete");

    const key = notification.provider_data?.idempotencyKey;
    const { data, error } = await this.resend.emails.send({
      from: this.from,
      to: notification.to,
      subject,
      html,
      text,
    }, { idempotencyKey: typeof key === "string" ? key : undefined, signal: AbortSignal.timeout(10_000) });
    if (error || !data) throw new Error(`Resend order email failed (${error?.name ?? "empty response"})`);
    return { id: data.id };
  }
}
