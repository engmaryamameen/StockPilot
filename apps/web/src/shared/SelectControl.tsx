import * as Select from "@radix-ui/react-select";
import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

export type SelectOption = { value: string; label: string };

export function SelectControl({
  label,
  value,
  onChange,
  options,
  required = false,
  searchable = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  required?: boolean;
  searchable?: boolean;
}) {
  const labelId = useId();
  const [mobile, setMobile] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 700px)").matches,
  );
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = () => setMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const selected = options.find((option) => option.value === value);
  const filtered = searchable
    ? options.filter((option) =>
        `${option.value} ${option.label}`
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
      )
    : options;
  const choose = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
  };
  return (
    <div className="field select-field">
      <span id={labelId}>{label}</span>
      {mobile ? (
        <Dialog.Root
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setQuery("");
          }}
        >
          <Dialog.Trigger
            type="button"
            className="select-trigger"
            aria-labelledby={labelId}
            disabled={!options.length}
          >
            <span>{selected?.label || "Select an option"}</span>
            <ChevronDown size={17} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="modal-backdrop select-sheet-backdrop" />
            <Dialog.Content
              className="modal select-sheet"
              aria-describedby={undefined}
            >
              <div className="modal-head">
                <Dialog.Title>{label}</Dialog.Title>
                <Dialog.Close className="icon" aria-label="Close options">
                  <X size={20} />
                </Dialog.Close>
              </div>
              {searchable && (
                <input
                  className="select-search"
                  aria-label={`Search ${label.toLowerCase()}`}
                  placeholder="Search by name or code"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              )}
              <div className="select-sheet-options">
                {filtered.map((option) => (
                  <button
                    type="button"
                    className="select-sheet-option"
                    data-selected={option.value === value ? "true" : undefined}
                    aria-label={`${option.label}${option.value === value ? ", selected" : ""}`}
                    key={option.value}
                    onClick={() => choose(option.value)}
                  >
                    <span>{option.label}</span>
                    {option.value === value && <Check size={18} />}
                  </button>
                ))}
                {!filtered.length && (
                  <p className="select-empty">No matching options</p>
                )}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : searchable ? (
        <Popover.Root
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setQuery("");
          }}
        >
          <Popover.Trigger
            type="button"
            className="select-trigger"
            aria-labelledby={labelId}
          >
            <span>{selected?.label || "Select an option"}</span>
            <ChevronDown size={17} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              className="select-content select-search-content"
              align="start"
              sideOffset={6}
            >
              <input
                className="select-search"
                aria-label={`Search ${label.toLowerCase()}`}
                placeholder="Search by name or code"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="select-search-options">
                {filtered.map((option) => (
                  <button
                    type="button"
                    className="select-sheet-option"
                    data-selected={option.value === value ? "true" : undefined}
                    key={option.value}
                    onClick={() => choose(option.value)}
                  >
                    <span>{option.label}</span>
                    {option.value === value && <Check size={17} />}
                  </button>
                ))}
                {!filtered.length && (
                  <p className="select-empty">No matching options</p>
                )}
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ) : (
        <Select.Root
          value={value || undefined}
          onValueChange={onChange}
          required={required}
        >
          <Select.Trigger className="select-trigger" aria-labelledby={labelId}>
            <Select.Value placeholder="Select an option" />
            <Select.Icon>
              <ChevronDown size={17} />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              className="select-content"
              position="popper"
              sideOffset={6}
            >
              <Select.Viewport>
                {options.map((option) => (
                  <Select.Item
                    className="select-option"
                    key={option.value}
                    value={option.value}
                  >
                    <Select.ItemText>{option.label}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check size={16} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      )}
    </div>
  );
}
