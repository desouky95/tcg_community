import { ComponentType, forwardRef, useEffect, useState } from "react";
import { Box, Button, Checkbox, Field, Flex, Popover, SingleSelect, SingleSelectOption, Tag, TextInput, Typography } from "@strapi/design-system";
import { useFetchClient } from "@strapi/strapi/admin";
import type { FieldProps } from "./MedusaPickerInput";

type Attribute = { handle: string; label: string; values: string[] };

/** Players and teams run into the thousands; editors search past this many. */
const MAX_SHOWN = 100;
const handleOf = (item: string) => item.slice(0, item.indexOf(":"));

/** Searchable checklist of one attribute's values; stays open while several are ticked. */
function ValuesPopover({ attribute, picked, disabled, onToggle }: {
  attribute: Attribute;
  picked: string[];
  disabled?: boolean;
  onToggle: (value: string, on: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const term = search.trim().toLocaleLowerCase();
  const matches = attribute.values.filter((value) => value.toLocaleLowerCase().includes(term));
  return (
    <Popover.Root onOpenChange={() => setSearch("")}>
      <Popover.Trigger>
        <Button type="button" variant="tertiary" size="S" disabled={disabled}>Choose values</Button>
      </Popover.Trigger>
      <Popover.Content align="start" aria-label={`${attribute.label} values`}>
        <Box padding={3} width="28rem">
          <TextInput
            aria-label={`Search ${attribute.label} values`}
            placeholder="Search values"
            size="S"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Box marginTop={2} maxHeight="24rem" overflow="auto">
            <Flex direction="column" alignItems="stretch" gap={2} padding={1}>
              {matches.slice(0, MAX_SHOWN).map((value) => (
                <Checkbox key={value} checked={picked.includes(value)} onCheckedChange={(on) => onToggle(value, on === true)}>
                  {value}
                </Checkbox>
              ))}
              {!matches.length && <Typography textColor="neutral600">{attribute.values.length ? "No values found" : "No values yet"}</Typography>}
              {matches.length > MAX_SHOWN && (
                <Typography variant="pi" textColor="neutral600">{`Showing ${MAX_SHOWN} of ${matches.length}. Search to narrow.`}</Typography>
              )}
            </Flex>
          </Box>
        </Box>
      </Popover.Content>
    </Popover.Root>
  );
}

/** Product attribute filters as storefront `"<handle>:<value>"` strings, appended to the link as `attr` parameters. */
const MedusaAttributeFiltersInput = forwardRef<HTMLDivElement, FieldProps<string[]>>(function MedusaAttributeFiltersInput(
  { name, value, onChange, label, labelAction, hint, disabled, required, error },
  ref,
) {
  const { get } = useFetchClient();
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Attributes just added, before a value is ticked.
  const [added, setAdded] = useState<string[]>([]);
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
  const handles = [...new Set([...selected.map(handleOf), ...added])];
  const unused = attributes.filter(({ handle }) => !handles.includes(handle));

  return (
    <Field.Root
      id={name}
      name={name}
      hint={hint}
      required={required}
      error={error ?? (failed ? "Product attributes are unavailable. Check the Medusa configuration and try again." : undefined)}
    >
      <Field.Label action={labelAction}>{label ?? "Product attribute filters"}</Field.Label>
      {handles.map((handle) => {
        const attribute = attributes.find((entry) => entry.handle === handle);
        const title = attribute?.label ?? handle;
        const picked = selected.filter((item) => handleOf(item) === handle).map((item) => item.slice(handle.length + 1));
        return (
          <Box key={handle} role="group" aria-label={title} padding={3} hasRadius borderColor="neutral200" background="neutral100">
            <Flex justifyContent="space-between" gap={2} wrap="wrap">
              <Typography variant="omega" fontWeight="bold">{title}</Typography>
              <Flex gap={2}>
                {attribute && (
                  <ValuesPopover
                    attribute={attribute}
                    picked={picked}
                    disabled={disabled}
                    onToggle={(entry, on) => {
                      const item = `${handle}:${entry}`;
                      // Keep the row while the last value is swapped for another.
                      setAdded((current) => [...new Set([...current, handle])]);
                      save(on ? [...selected, item] : selected.filter((other) => other !== item));
                    }}
                  />
                )}
                <Button
                  type="button"
                  variant="danger-light"
                  size="S"
                  disabled={disabled}
                  aria-label={`Remove ${title}`}
                  onClick={() => {
                    setAdded((current) => current.filter((other) => other !== handle));
                    if (picked.length) save(selected.filter((item) => handleOf(item) !== handle));
                  }}
                >
                  Remove
                </Button>
              </Flex>
            </Flex>
            <Flex gap={1} wrap="wrap" marginTop={2}>
              {picked.map((entry) => (
                <Tag
                  key={entry}
                  icon={<Typography aria-hidden="true" variant="omega" fontWeight="bold" textColor="primary600">×</Typography>}
                  label={`Remove ${title}: ${entry}`}
                  disabled={disabled}
                  onClick={() => save(selected.filter((item) => item !== `${handle}:${entry}`))}
                >
                  {attribute && !attribute.values.includes(entry) ? `${entry} (no longer available)` : entry}
                </Tag>
              ))}
              {!picked.length && <Typography variant="pi" textColor="neutral600">No values chosen, so this attribute does not filter yet.</Typography>}
            </Flex>
          </Box>
        );
      })}
      <SingleSelect
        ref={ref}
        aria-label="Add an attribute"
        placeholder={loading ? "Loading attributes…" : handles.length ? "Add another attribute" : "Add an attribute"}
        value=""
        disabled={disabled || loading || failed || !unused.length}
        onChange={(handle) => setAdded([...added, String(handle)])}
      >
        {unused.map(({ handle, label: title }) => (
          <SingleSelectOption key={handle} value={handle}>{title}</SingleSelectOption>
        ))}
      </SingleSelect>
      <Typography variant="pi" textColor="neutral600">
        Products match any value of one attribute, and every attribute you add.
      </Typography>
      <Field.Hint />
      <Field.Error />
    </Field.Root>
  );
});

export default MedusaAttributeFiltersInput as any as ComponentType;
