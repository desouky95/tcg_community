import { ComponentType, forwardRef, useEffect, useState } from "react";
import { useFetchClient } from "@strapi/strapi/admin";

type Attribute = { handle: string; label: string; values: string[] };
type Props = {
  name: string;
  value?: unknown;
  onChange: (event: {
    target: { name: string; value: string[] | null; type: string };
  }) => void;
  disabled?: boolean;
  error?: string | { id?: string; defaultMessage?: string };
};

/** Product attribute filters as storefront `"<handle>:<value>"` strings, appended to the link as `attr` parameters. */
const MedusaAttributeFiltersInput = forwardRef<HTMLSelectElement, Props>(function MedusaAttributeFiltersInput(
  { name, value, onChange, disabled, error },
  ref,
) {
  const { get } = useFetchClient();
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [handle, setHandle] = useState("");
  const [choice, setChoice] = useState("");
  const selected = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

  useEffect(() => {
    let active = true;
    get<any>("/medusa-collections/attributes")
      .then(({ data }) => {
        if (active) setAttributes(data.attributes);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [get]);

  const save = (next: string[]) =>
    onChange({ target: { name, value: next.length ? next : null, type: "json" } });
  const labelOf = (item: string) => {
    const at = item.indexOf(":");
    const attribute = attributes.find((entry) => entry.handle === item.slice(0, at));
    const known = attribute?.values.includes(item.slice(at + 1));
    return `${attribute?.label ?? item.slice(0, at)}: ${item.slice(at + 1)}${attributes.length && !known ? " (no longer available)" : ""}`;
  };
  const current = attributes.find((entry) => entry.handle === handle);

  return (
    <div>
      {selected.length > 0 && (
        <ul aria-label="Selected filters">
          {selected.map((item) => (
            <li key={item}>
              {labelOf(item)}{" "}
              <button type="button" disabled={disabled} onClick={() => save(selected.filter((entry) => entry !== item))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {loading ? (
        <p role="status">Loading product attributes…</p>
      ) : failed ? (
        <p role="alert">Product attributes are unavailable. Check Medusa configuration and try again.</p>
      ) : (
        <div>
          <select
            ref={ref}
            aria-label="Product attribute"
            value={handle}
            disabled={disabled}
            onChange={(event) => {
              setHandle(event.target.value);
              setChoice("");
            }}
          >
            <option value="">Select an attribute</option>
            {attributes.map((entry) => (
              <option key={entry.handle} value={entry.handle}>
                {entry.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Attribute value"
            value={choice}
            disabled={disabled || !current}
            onChange={(event) => setChoice(event.target.value)}
          >
            <option value="">{current && !current.values.length ? "No values yet" : "Select a value"}</option>
            {current?.values.map((entry) => (
              <option key={entry} value={entry} disabled={selected.includes(`${handle}:${entry}`)}>
                {entry}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={disabled || !choice}
            onClick={() => {
              save([...selected, `${handle}:${choice}`]);
              setChoice("");
            }}
          >
            Add filter
          </button>
        </div>
      )}
      {error && <p role="alert">{typeof error === "string" ? error : error.defaultMessage ?? error.id ?? "Invalid filters"}</p>}
    </div>
  );
});

export default MedusaAttributeFiltersInput as any as ComponentType;
