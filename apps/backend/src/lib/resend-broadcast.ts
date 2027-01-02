import { Resend } from "resend";

import type { BroadcastRecipient } from "./broadcast";

export type ResendConfig = { apiKey: string; from: string };
type Result<T> = { data: T | null; error: { name: string; message: string } | null };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const usesMailpit = () => process.env.NODE_ENV === "development" && Boolean(process.env.BACKEND_MAILPIT_URL);

/** Real broadcasts need Resend. Development with Mailpit never reaches customers. */
export function resendBroadcastConfig() {
  const apiKey = process.env.BACKEND_RESEND_API_KEY;
  const from = process.env.BACKEND_ORDER_EMAIL_FROM;
  return apiKey && from && !usesMailpit() ? { apiKey, from } : undefined;
}

const failedWith = (result: Result<unknown>, name: string) => result.error?.name === name;

async function withRateLimitRetry<T>(request: () => Promise<Result<T>>) {
  let result = await request();
  for (let attempt = 1; attempt < 6 && failedWith(result, "rate_limit_exceeded"); attempt++) {
    await wait(1000 * attempt);
    result = await request();
  }
  return result;
}

function unwrap<T>(action: string, { data, error }: Result<T>): T {
  if (error) throw new Error(`Resend could not ${action}: ${error.message}`);
  if (!data) throw new Error(`Resend could not ${action}: empty response`);
  return data;
}

const call = async <T>(action: string, request: () => Promise<Result<T>>) => unwrap(action, await withRateLimitRetry(request));

/** Adding by email keeps an existing contact's unsubscribed state untouched. */
async function addToSegment(resend: Resend, segmentId: string, { email, first_name, last_name }: BroadcastRecipient) {
  const added = await withRateLimitRetry(() => resend.contacts.segments.add({ email, segmentId }));
  if (!failedWith(added, "not_found")) return unwrap("add a contact", added);
  return call("create a contact", () => resend.contacts.create({
    email, firstName: first_name, lastName: last_name, segments: [{ id: segmentId }],
  }));
}

/** Creates an unsent Resend broadcast for exactly these recipients. */
export async function createResendBroadcast({ apiKey, from }: ResendConfig, input: {
  name: string;
  recipients: BroadcastRecipient[];
  content: { subject: string; html: string; text: string };
}) {
  const resend = new Resend(apiKey);
  const segment = await call("create a segment", () => resend.segments.create({ name: input.name }));
  try {
    // shortcut: one contact at a time leaves room in Resend's 10 requests/second for order emails (about 4 minutes
    // per 1000 people). Move to contact imports once Resend documents how they treat unsubscribed contacts.
    for (const recipient of input.recipients) {
      await addToSegment(resend, segment.id, recipient);
      await wait(250);
    }
    const broadcast = await call("create the broadcast", () => resend.broadcasts.create({
      name: input.name, segmentId: segment.id, from, ...input.content,
    }));
    return broadcast.id;
  } catch (error) {
    await resend.segments.remove(segment.id).catch(() => undefined);
    throw error;
  }
}

/** Sends once: a broadcast that already left draft is never sent again. */
export async function sendResendBroadcast({ apiKey }: ResendConfig, id: string) {
  const resend = new Resend(apiKey);
  const broadcast = await call("read the broadcast", () => resend.broadcasts.get(id));
  if (broadcast.status === "draft") await call("send the broadcast", () => resend.broadcasts.send(id));
}
