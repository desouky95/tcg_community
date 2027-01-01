import { StatusBadge } from "@medusajs/ui";

export type Content = {
  locale: "en" | "ar";
  subject: string;
  preview?: string;
  heading: string;
  intro?: string;
  action?: { label: string; url: string };
  image?: { url: string; alt: string };
  promo?: { code: string; details?: string };
  message?: string;
  product_ids?: string[];
};

export type Broadcast = {
  id: string;
  status: "draft" | "sending" | "sent" | "failed";
  content: Content;
  customer_ids: string[];
  recipient_count: number | null;
  resend_broadcast_id: string | null;
  error: string | null;
  sent_at: string | null;
  created_at: string;
};

const statuses = {
  draft: ["grey", "Draft"],
  sending: ["orange", "Sending"],
  sent: ["green", "Sent"],
  failed: ["red", "Failed"],
} as const;

export const BroadcastStatus = ({ status }: { status: Broadcast["status"] }) => (
  <StatusBadge color={statuses[status][0]}>{statuses[status][1]}</StatusBadge>
);
