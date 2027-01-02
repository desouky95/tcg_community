import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { sdk } from "../../../lib/client";
import { useUnsavedGuard } from "../../missing-list/components/use-unsaved-guard";
import { Delivery } from "../components/delivery";
import { DetailFields, HeadlineFields, PromoFields } from "../components/fields";
import { ChosenCustomers, pickers } from "../components/pickers";
import { Preview } from "../components/preview";
import { blank, type Form, problem, type SetForm, toContent, toForm } from "../form";
import { type Broadcast, BroadcastStatus } from "../status";

const onError = (error: Error) => toast.error(error.message);

// Once Resend holds the broadcast, its content there is what gets sent.
const isEditable = ({ status, resend_broadcast_id }: Broadcast) => ["draft", "failed"].includes(status) && !resend_broadcast_id;

function DeleteButton({ id, allowLeave }: { id: string; allowLeave: () => void }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const prompt = usePrompt();
  const remove = useMutation({
    mutationFn: () => sdk.client.fetch(`/admin/broadcasts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      allowLeave();
      navigate("/broadcasts", { replace: true });
      return client.invalidateQueries({ queryKey: ["broadcasts"] });
    },
    onError,
  });
  const confirm = async () => {
    if (await prompt({ title: "Delete this draft?", description: "You can't undo this.", confirmText: "Delete", cancelText: "Cancel" })) remove.mutate();
  };
  return <Button size="small" variant="secondary" isLoading={remove.isPending} onClick={confirm}>Delete</Button>;
}

const Title = ({ broadcast }: { broadcast?: Broadcast }) => (
  <div className="flex items-center gap-3">
    <Heading level="h1">{broadcast ? "Broadcast" : "New broadcast"}</Heading>
    {broadcast && <BroadcastStatus status={broadcast.status} />}
  </div>
);

const Problem = ({ message }: { message?: string | null }) =>
  (message ? <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">{message}</Text> : null);

function useSave(id: string | undefined, allowLeave: () => void, onSaved: (form: Form) => void) {
  const navigate = useNavigate();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (form: Form) => sdk.client.fetch<{ broadcast: Broadcast }>(["/admin/broadcasts", id].filter(Boolean).join("/"), {
      method: "POST", body: { content: toContent(form), customer_ids: form.customerIds },
    }),
    onSuccess: async ({ broadcast }, form) => {
      onSaved(form);
      toast.success("Draft saved");
      await client.invalidateQueries({ queryKey: ["broadcasts"] });
      if (id) return;
      allowLeave();
      navigate(`/broadcasts/${broadcast.id}`, { replace: true });
    },
    onError,
  });
}

function Editor({ broadcast, initial, editable }: { broadcast?: Broadcast; initial: Form; editable: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [form, setForm] = useState(initial);
  const [picking, setPicking] = useState<keyof typeof pickers>();
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const allowLeave = useUnsavedGuard(dirty);
  const save = useSave(broadcast?.id, allowLeave, setSaved);
  const invalid = problem(form);
  const set: SetForm = (patch) => setForm((current) => ({ ...current, ...patch }));
  const fields = { form, set, disabled: !editable || save.isPending, problem: dirty ? invalid : undefined };
  const ActivePicker = picking && (editable ? pickers[picking] : ChosenCustomers);

  return (
    <div className="grid items-start gap-3 min-[1400px]:grid-cols-[minmax(0,1fr)_674px]">
      <div className="grid gap-3">
        <Container className="divide-y p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <Title broadcast={broadcast} />
            <EditorActions id={broadcast?.id} editable={editable} allowLeave={allowLeave} saving={save.isPending} canSave={dirty && !invalid} onSave={() => save.mutate(form)} />
          </div>
          <Problem message={broadcast?.error} />
          <HeadlineFields {...fields} />
          <PromoFields {...fields} />
          <DetailFields {...fields} onChooseProducts={() => setPicking("products")} />
        </Container>
        <Delivery broadcast={broadcast} dirty={dirty} selected={form.customerIds.length} editable={editable} onChoose={() => setPicking("customers")} />
      </div>
      <Preview content={toContent(form)} />
      {ActivePicker && <ActivePicker form={form} set={set} onClose={() => setPicking(undefined)} />}
    </div>
  );
}

const EditorActions = ({ id, editable, allowLeave, saving, canSave, onSave }: {
  id?: string; editable: boolean; allowLeave: () => void; saving: boolean; canSave: boolean; onSave: () => void;
}) => (editable ? (
  <div className="flex gap-2">
    {id && <DeleteButton id={id} allowLeave={allowLeave} />}
    <Button size="small" disabled={!canSave} isLoading={saving} onClick={onSave}>Save draft</Button>
  </div>
) : null);

function SavedBroadcast({ id }: { id: string }) {
  const { data, error } = useQuery({
    queryKey: ["broadcasts", "detail", id],
    queryFn: async () => (await sdk.client.fetch<{ broadcast: Broadcast }>(`/admin/broadcasts/${id}`)).broadcast,
    refetchInterval: ({ state }) => (state.data?.status === "sending" ? 3000 : false),
  });
  if (error) return <Container><Text size="small" role="alert" className="text-ui-fg-error">{error.message}</Text></Container>;
  if (!data) return <Container><Text size="small" role="status">Loading broadcast…</Text></Container>;
  return <Editor broadcast={data} initial={toForm(data)} editable={isEditable(data)} />;
}

const BroadcastPage = () => {
  const { id } = useParams();
  return id === "new" ? <Editor key="new" initial={blank} editable /> : <SavedBroadcast key={id} id={id!} />;
};

export const handle = { breadcrumb: () => "Broadcast" };
export default BroadcastPage;
