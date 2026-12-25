import { ComponentType, forwardRef, ReactNode, useEffect, useState } from "react";
// Not in package.json: Strapi's admin build aliases it to its own copy, and a second one would split the theme.
import { Combobox, ComboboxOption, Field } from "@strapi/design-system";
import { useFetchClient } from "@strapi/strapi/admin";

type Item = { id: string; title: string };
/** `resource` is the plugin route and response key; `noun` is the singular label. */
type Config = { resource: "collections" | "categories"; noun: string };
/** What Strapi passes to every custom field input. */
export type FieldProps<T> = {
  name: string;
  value?: T | null;
  onChange: (event: { target: { name: string; value: T | null; type: string } }) => void;
  label?: ReactNode;
  labelAction?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  error?: string;
};

export function createMedusaPicker({ resource, noun }: Config) {
  const MedusaPickerInput = forwardRef<HTMLInputElement, FieldProps<string>>(function MedusaPickerInput(
    { name, value, onChange, label, labelAction, hint, disabled, required, error },
    ref,
  ) {
    const { get } = useFetchClient();
    const [open, setOpen] = useState(false);
    // What the editor is typing; null shows the saved choice.
    const [typed, setTyped] = useState<string | null>(null);
    const [items, setItems] = useState<Item[]>([]);
    const [count, setCount] = useState(0);
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [selected, setSelected] = useState<Item | null>(null);
    const [missing, setMissing] = useState(false);
    const query = typed ?? "";

    // The saved value is an ID; look up its title.
    useEffect(() => {
      setMissing(false);
      if (!value || selected?.id === value) return;
      let active = true;
      get<any>(`/medusa-collections/${resource}`, { params: { id: value } })
        .then(({ data }) => {
          if (!active) return;
          setSelected(data[resource][0] ?? null);
          setMissing(data[resource].length === 0);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
      return () => {
        active = false;
      };
    }, [get, value, selected?.id]);

    useEffect(() => {
      if (!open) return;
      let active = true;
      setLoading(true);
      const timer = window.setTimeout(() => {
        get<any>(`/medusa-collections/${resource}`, { params: { q: query, offset } })
          .then(({ data }) => {
            if (!active) return;
            setItems((current) => (offset ? [...current, ...data[resource]] : data[resource]));
            setCount(data.count);
            setFailed(false);
          })
          .catch(() => {
            if (active) setFailed(true);
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      }, query && !offset ? 250 : 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }, [get, open, query, offset]);

    const changeOpen = (next: boolean) => {
      setOpen(next);
      setOffset(0);
      if (!next) setTyped(null);
    };
    const save = (item: Item | null) => {
      setSelected(item);
      onChange({ target: { name, value: item?.id ?? null, type: "string" } });
    };
    const problem = failed
      ? `Medusa ${resource} are unavailable. Check the Medusa configuration and try again.`
      : missing
        ? `This ${noun} is no longer in Medusa. Choose another one.`
        : undefined;

    return (
      <Field.Root id={name} name={name} hint={hint} required={required} error={error ?? problem}>
        <Field.Label action={labelAction}>{label ?? `Medusa ${noun}`}</Field.Label>
        <Combobox
          ref={ref}
          // Medusa does the searching; the other modes hide results that do not start with the typed text.
          autocomplete="none"
          placeholder={`Search and select a ${noun}`}
          disabled={disabled}
          open={open}
          onOpenChange={changeOpen}
          value={value ?? undefined}
          textValue={typed ?? (value ? (selected?.id === value ? selected.title : value) : "")}
          // Typing replaces the current choice's name instead of adding to it.
          onFocus={(event) => event.currentTarget.select()}
          onInputChange={(event) => {
            setTyped(event.target.value);
            setOffset(0);
            setOpen(true);
          }}
          // The combobox also reports "nothing" on blur and Escape; only the clear button may empty the field.
          onChange={(id) => {
            const item = items.find((entry) => entry.id === id);
            if (item && item.id !== value) save(item);
          }}
          onClear={value && !disabled ? () => save(null) : undefined}
          clearLabel={`Clear ${noun}`}
          loading={loading}
          loadingMessage={`Loading ${resource}…`}
          noOptionsMessage={() => (failed ? `Medusa ${resource} are unavailable` : `No ${resource} found`)}
          hasMoreItems={!loading && items.length < count}
          onLoadMore={() => setOffset(items.length)}
        >
          {items.map((item) => (
            <ComboboxOption key={item.id} value={item.id} textValue={item.title}>
              {item.title}
            </ComboboxOption>
          ))}
        </Combobox>
        <Field.Hint />
        <Field.Error />
      </Field.Root>
    );
  });

  return MedusaPickerInput as any as ComponentType;
}
