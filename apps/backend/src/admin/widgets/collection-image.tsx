import { useRef, useState } from "react";
import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { Button, Container, Text } from "@medusajs/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sdk } from "../lib/client";

const MAX_SIZE = 10 * 1024 * 1024;

/** Collection share image: stored in `metadata.image`, used for Open Graph previews on the storefront. */
const CollectionImageWidget = ({
  data,
}: DetailWidgetProps<HttpTypes.AdminCollection>) => {
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const current =
    typeof data.metadata?.image === "string" ? data.metadata.image : undefined;
  const save = useMutation({
    mutationFn: async (file: File | null) => {
      const image = file
        ? (await sdk.admin.upload.create({ files: [file] })).files[0]?.url
        : "";
      if (file && !image) throw new Error("Upload returned no file URL.");
      // Medusa deletes a metadata key when its value is an empty string.
      return sdk.admin.productCollection.update(data.id, {
        metadata: { ...data.metadata, image },
      });
    },
    onSuccess: async (_, file) => {
      if (inputRef.current) inputRef.current.value = "";
      setMessage(file ? "Collection image saved." : "Collection image removed.");
      await queryClient.invalidateQueries();
    },
    onError: (error) =>
      setMessage(
        error instanceof Error ? error.message : "Save failed. Please try again.",
      ),
  });
  return (
    <Container className="px-6 py-4">
      <Text size="small" leading="compact" weight="plus">
        Collection image
      </Text>
      <Text size="small" leading="compact" className="mt-2 text-ui-fg-subtle">
        Shown when the collection page is shared on social media. Use JPG or
        PNG, ideally 1200×630, up to 10 MB.
      </Text>
      {current && (
        <img
          src={current}
          alt={`${data.title} collection image`}
          className="mt-4 max-h-40 rounded-md border object-contain"
        />
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          aria-label="Choose collection image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={save.isPending}
          onChange={(event) => {
            const selected = event.target.files?.[0];
            setMessage("");
            if (!selected) return;
            if (!selected.type.startsWith("image/") || selected.size > MAX_SIZE) {
              event.target.value = "";
              setMessage("Choose a JPG, PNG or WebP image no larger than 10 MB.");
              return;
            }
            save.mutate(selected);
          }}
        />
        {current && (
          <Button
            size="small"
            variant="secondary"
            disabled={save.isPending}
            onClick={() => save.mutate(null)}
          >
            Remove image
          </Button>
        )}
      </div>
      {(save.isPending || message) && (
        <Text size="small" className="mt-2" role="status">
          {save.isPending ? "Saving image…" : message}
        </Text>
      )}
    </Container>
  );
};

export const config = defineWidgetConfig({ zone: "product_collection.details.after" });
export default CollectionImageWidget;
