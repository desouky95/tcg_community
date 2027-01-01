import { Container, Tabs, Text } from "@medusajs/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sdk } from "../../../lib/client";
import type { Content } from "../status";

/** The value once it has stopped changing for half a second. */
function useSettled(value: string) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), 500);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

// The subject isn't part of the picture, so a missing one must not block it.
const loadPreview = async (content: Content) => (await sdk.client.fetch<{ html: string }>("/admin/broadcast-preview", {
  method: "POST", body: { ...content, subject: content.subject || "Preview" },
})).html;

function PreviewFrame({ content, width }: { content: Content; width: string }) {
  const { data, error } = useQuery({
    queryKey: ["broadcast-preview", content], retry: false, placeholderData: keepPreviousData, queryFn: () => loadPreview(content),
  });
  if (error) return <Text size="small" role="alert" className="px-6 py-4 text-ui-fg-error">{error.message}</Text>;
  return (
    <div className="overflow-x-auto bg-ui-bg-subtle p-4">
      <iframe title="Email preview" sandbox="" srcDoc={data} style={{ width: Number(width), height: 760 }} className="mx-auto block border-0" />
    </div>
  );
}

export function Preview({ content }: { content: Content }) {
  const [width, setWidth] = useState("640");
  const settled = JSON.parse(useSettled(JSON.stringify(content))) as Content;
  return (
    <Container className="divide-y p-0 min-[1400px]:sticky min-[1400px]:top-3">
      <div className="flex items-center justify-between px-6 py-4">
        <Text size="small" leading="compact" weight="plus">Preview</Text>
        <Tabs value={width} onValueChange={setWidth}>
          <Tabs.List>
            <Tabs.Trigger value="640">Desktop</Tabs.Trigger>
            <Tabs.Trigger value="375">Phone</Tabs.Trigger>
          </Tabs.List>
        </Tabs>
      </div>
      {settled.heading
        ? <PreviewFrame content={settled} width={width} />
        : <Text size="small" className="px-6 py-4 text-ui-fg-subtle">Write a headline to see the email.</Text>}
    </Container>
  );
}
