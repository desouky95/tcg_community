import type { ProviderSendNotificationDTO } from "@medusajs/framework/types";
import { AbstractNotificationProviderService } from "@medusajs/framework/utils";
import { Resend } from "resend";

type Options = { apiKey?: string; from: string; mailpitUrl?: string };

export default class ResendNotificationProvider extends AbstractNotificationProviderService {
  static identifier = "next-pull-resend";
  private readonly resend?: Resend;
  private readonly mailpitUrl?: URL;
  private readonly from: string;

  constructor(_container: unknown, options: Options) {
    super();
    if (options.mailpitUrl) {
      this.mailpitUrl = new URL("/api/v1/send", options.mailpitUrl);
    } else {
      this.resend = new Resend(options.apiKey);
    }
    this.from = options.from;
  }

  async send(notification: ProviderSendNotificationDTO) {
    const { subject, html, text } = notification.content ?? {};
    if (!subject || !html || !text) throw new Error("Order email content is incomplete");

    if (this.mailpitUrl) {
      const response = await fetch(this.mailpitUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          From: { Name: "Next Pull", Email: this.from },
          To: [{ Email: notification.to }],
          Subject: subject,
          HTML: html,
          Text: text,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`Mailpit order email failed (HTTP ${response.status})`);
      const { ID } = await response.json();
      if (typeof ID !== "string" || !ID) throw new Error("Mailpit order email response is missing its ID");
      return { id: ID };
    }

    if (!this.resend) throw new Error("Resend order email is not configured");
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
