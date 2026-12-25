import { useState } from 'react';
import { Badge, Input, Label } from '@medusajs/ui';

export type Attribute = { id: string; handle: string; label: string; values: { id: string; value: string }[] };
export type Selection = Record<string, string[]>;

/** Release follows the product type in the search index, so it is not edited by hand. */
export const isEditable = (attribute: Attribute) => attribute.handle !== 'release';

const MAX_OPTIONS = 8;

export const toSelection = (rows: { attribute_id: string; value: string }[]) =>
  rows.reduce<Selection>((acc, row) => ({ ...acc, [row.attribute_id]: [...(acc[row.attribute_id] ?? []), row.value] }), {});

/** Search existing lookup values as you type; Enter on no match creates a new one. */
export const AttributeField = ({ attribute, selected, onAdd, onRemove }: {
  attribute: Attribute;
  selected: string[];
  onAdd: (value: string) => void;
  onRemove: (value: string) => void;
}) => {
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputId = `product-attribute-${attribute.handle}`;
  const listId = `${inputId}-options`;

  const term = draft.trim().toLowerCase();
  const taken = new Set(selected.map((value) => value.toLowerCase()));
  const matches = attribute.values
    .map((value) => value.value)
    .filter((value) => !taken.has(value.toLowerCase()) && value.toLowerCase().includes(term))
    .sort((a, b) => Number(!a.toLowerCase().startsWith(term)) - Number(!b.toLowerCase().startsWith(term)) || a.localeCompare(b))
    .slice(0, MAX_OPTIONS);
  const exists = attribute.values.some((value) => value.value.toLowerCase() === term);
  const options = [
    ...matches.map((value) => ({ value, label: value })),
    ...(term && !exists && !taken.has(term) ? [{ value: draft.trim(), label: `Create "${draft.trim()}"` }] : []),
  ];
  const expanded = open && options.length > 0;

  const choose = (value: string) => {
    onAdd(value);
    setDraft('');
    setActive(0);
  };

  return <div>
    <Label size="small" htmlFor={inputId}>{attribute.label}</Label>
    {selected.length > 0 && <div className="mt-1 flex flex-wrap gap-1">
      {selected.map((value) =>
        <Badge key={value} size="2xsmall">
          {value}
          <button type="button" className="ml-1" aria-label={`Remove ${value}`} onClick={() => onRemove(value)}>×</button>
        </Badge>)}
    </div>}
    <div className="relative mt-1">
      <Input
        id={inputId}
        size="small"
        role="combobox"
        autoComplete="off"
        placeholder={`Search ${attribute.label.toLowerCase()}`}
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded ? `${listId}-${active}` : undefined}
        value={draft}
        onChange={(event) => { setDraft(event.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); setActive((index) => Math.min(index + 1, options.length - 1)); }
          else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
          else if (event.key === 'Enter') { event.preventDefault(); if (expanded && options[active]) choose(options[active].value); }
          else if (event.key === 'Escape') setOpen(false);
        }}
      />
      {expanded && <ul id={listId} role="listbox" aria-label={`${attribute.label} values`}
        className="bg-ui-bg-component shadow-elevation-flyout absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg p-1">
        {options.map((option, index) =>
          <li key={option.label} id={`${listId}-${index}`} role="option" aria-selected={index === active}
            className={`txt-small cursor-pointer rounded-md px-2 py-1.5 ${index === active ? 'bg-ui-bg-component-hover' : ''}`}
            // mousedown keeps focus in the input so blur doesn't close the list first.
            onMouseDown={(event) => { event.preventDefault(); choose(option.value); }}
            onMouseEnter={() => setActive(index)}>
            {option.label}
          </li>)}
      </ul>}
    </div>
  </div>;
};
