import { Button, Container, Input, Text, toast, usePrompt } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { sdk } from "../../../lib/client";
import type { Broadcast } from "../status";
import { Field } from "./fields";

const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;
const countOf = (broadcast: Broadcast) => broadcast.recipient_count ?? 0;

function TestForm({ id, dirty }: { id: string; dirty: boolean }) {
  const [typed, setTyped] = useState<string>();
  const { data: mine = "" } = useQuery({ queryKey: ["broadcast-me"], queryFn: async () => (await sdk.admin.user.me()).user.email });
  const email = typed ?? mine;
  const test = useMutation({
    mutationFn: () => sdk.client.fetch(`/admin/broadcasts/${id}/test`, { method: "POST", body: { email } }),
    onSuccess: () => toast.success(`Test sent to ${email}`),
    onError: (error) => toast.error(error.message),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    test.mutate();
  };
  return (
    <form className="flex items-end gap-2 px-6 py-4" onSubmit={submit}>
      <div className="flex-1">
        <Field id="testEmail" label="Send a test to"><Input id="testEmail" type="email" required value={email} onChange={(event) => setTyped(event.target.value)} /></Field>
      </div>
      <Button type="submit" size="small" variant="secondary" disabled={dirty} isLoading={test.isPending}>Send test</Button>
    </form>
  );
}

function blocker(broadcast: Broadcast, dirty: boolean) {
  if (broadcast.status === "sending") return "Sending. You can leave this page.";
  if (dirty) return "Save the draft before sending.";
  if (!countOf(broadcast)) return "Choose at least one customer who has not unsubscribed.";
}

function SendRow({ broadcast, dirty }: { broadcast: Broadcast; dirty: boolean }) {
  const client = useQueryClient();
  const prompt = usePrompt();
  const count = countOf(broadcast);
  const blocked = blocker(broadcast, dirty);
  const send = useMutation({
    mutationFn: () => sdk.client.fetch(`/admin/broadcasts/${broadcast.id}/send`, { method: "POST", body: { recipient_count: count } }),
    onSuccess: () => toast.success("Sending started"),
    onError: (error) => toast.error(error.message),
    onSettled: () => client.invalidateQueries({ queryKey: ["broadcasts"] }),
  });
  const confirm = async () => {
    const confirmed = await prompt({
      title: `Email ${people(count)}?`,
      description: `"${broadcast.content.subject}" goes out right away and can't be recalled. People who unsubscribed are skipped.`,
      confirmText: `Send to ${people(count)}`,
      cancelText: "Cancel",
      variant: "confirmation",
    });
    if (confirmed) send.mutate();
  };
  return (
    <div className="flex items-center justify-between gap-3 px-6 py-4">
      <Text size="small" className="text-ui-fg-subtle">{blocked ?? "Ready to send."}</Text>
      <Button size="small" disabled={Boolean(blocked)} isLoading={send.isPending} onClick={confirm}>
        {broadcast.status === "failed" ? "Try again" : "Send broadcast"}
      </Button>
    </div>
  );
}

const SentRow = ({ broadcast }: { broadcast: Broadcast }) => (
  <Text size="small" className="px-6 py-4">
    Handed to Resend on {new Date(broadcast.sent_at!).toLocaleString()} for {people(countOf(broadcast))}. Opens and clicks are in Resend.
  </Text>
);

const SavedRows = ({ broadcast, dirty }: { broadcast: Broadcast; dirty: boolean }) => (
  <>
    <TestForm id={broadcast.id} dirty={dirty} />
    {broadcast.status === "sent" ? <SentRow broadcast={broadcast} /> : <SendRow broadcast={broadcast} dirty={dirty} />}
  </>
);

export function Delivery({ broadcast, dirty, selected, editable, onChoose }: {
  broadcast?: Broadcast; dirty: boolean; selected: number; editable: boolean; onChoose: () => void;
}) {
  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between gap-3 px-6 py-4">
        <div>
          <Text size="small" leading="compact" weight="plus">Recipients</Text>
          <Text size="small" className="text-ui-fg-subtle">{selected} selected</Text>
        </div>
        <Button size="small" variant="secondary" disabled={!editable && !selected} onClick={onChoose}>{editable ? "Choose customers" : "View customers"}</Button>
      </div>
      {broadcast
        ? <SavedRows broadcast={broadcast} dirty={dirty} />
        : <Text size="small" className="px-6 py-4 text-ui-fg-subtle">Save the draft to test or send it.</Text>}
    </Container>
  );
}
