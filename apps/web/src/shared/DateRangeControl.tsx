import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import { CalendarIcon } from "./icons";
import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";

const localDate = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
const parseDate = (value: string) => new Date(`${value}T12:00:00`);
const displayDate = (value: string) =>
  parseDate(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export function DateRangeControl({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();
  const apply = (start: Date, end: Date) => {
    onChange(localDate(start), localDate(end));
    setDraft(undefined);
    setOpen(false);
  };
  const preset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days + 1);
    apply(start, end);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className="date-trigger"
        aria-label="Choose reporting date range"
      >
        <CalendarIcon size={18} />
        <span>
          {displayDate(from)} – {displayDate(to)}
        </span>
        <ChevronDown size={16} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="date-popover" align="start" sideOffset={8}>
          <div className="date-presets" aria-label="Date range presets">
            <button onClick={() => preset(1)}>Today</button>
            <button onClick={() => preset(7)}>Last 7 days</button>
            <button onClick={() => preset(30)}>Last 30 days</button>
          </div>
          <DayPicker
            mode="range"
            selected={draft ?? { from: parseDate(from), to: parseDate(to) }}
            onSelect={(range) => setDraft(range)}
            numberOfMonths={1}
            disabled={{ after: new Date() }}
            fixedWeeks
          />
          <div className="date-actions">
            <span>
              {draft?.from
                ? displayDate(localDate(draft.from))
                : "Select a start date"}
              {draft?.to ? ` – ${displayDate(localDate(draft.to))}` : ""}
            </span>
            <button
              className="primary"
              disabled={!draft?.from || !draft?.to}
              onClick={() => {
                if (draft?.from && draft.to) apply(draft.from, draft.to);
              }}
            >
              Apply
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
