import * as Dialog from "@radix-ui/react-dialog";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DayPicker, type ChevronProps, type DateRange } from "react-day-picker";
import { CalendarIcon } from "./icons";

const localDate = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
const parseDate = (value: string) => new Date(`${value}T12:00:00`);
const displayDate = (value: string) =>
  parseDate(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function CalendarChevron({ orientation, className, style }: ChevronProps) {
  const Icon =
    orientation === "left"
      ? ChevronLeft
      : orientation === "right"
        ? ChevronRight
        : orientation === "up"
          ? ChevronUp
          : ChevronDown;
  return (
    <Icon
      size={23}
      strokeWidth={2.8}
      className={className}
      style={style}
      aria-hidden="true"
    />
  );
}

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
  const [wide, setWide] = useState(
    () => window.matchMedia("(min-width: 801px)").matches,
  );
  const [draft, setDraft] = useState<DateRange>();
  const [hovered, setHovered] = useState<Date>();

  useEffect(() => {
    const media = window.matchMedia("(min-width: 801px)");
    const update = () => {
      setWide(media.matches);
      setOpen(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (next) {
      setDraft(undefined);
      setHovered(undefined);
    }
  };
  const apply = (start: Date, end: Date) => {
    onChange(localDate(start), localDate(end));
    setOpen(false);
  };
  const preset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days + 1);
    apply(start, end);
  };
  const preview =
    draft?.from && !draft.to && hovered
      ? {
          from: draft.from < hovered ? draft.from : hovered,
          to: draft.from < hovered ? hovered : draft.from,
        }
      : undefined;
  const selected = draft ?? { from: parseDate(from), to: parseDate(to) };
  const defaultMonth = parseDate(to);
  defaultMonth.setMonth(defaultMonth.getMonth() - (wide ? 1 : 0), 1);

  const trigger = (
    <button className="date-trigger" aria-label="Choose reporting date range">
      <CalendarIcon size={18} aria-hidden="true" />
      <span>
        {displayDate(from)} – {displayDate(to)}
      </span>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
  );
  const calendar = (
    <>
      <div className="date-presets" aria-label="Date range presets">
        <button onClick={() => preset(1)}>Today</button>
        <button onClick={() => preset(7)}>Last 7 days</button>
        <button onClick={() => preset(30)}>Last 30 days</button>
      </div>
      <div onMouseLeave={() => setHovered(undefined)}>
        <DayPicker
          components={{ Chevron: CalendarChevron }}
          mode="range"
          selected={selected}
          onSelect={(_range, day) => {
            setDraft((current) => {
              if (!current?.from || current.to) return { from: day };
              return day < current.from
                ? { from: day, to: current.from }
                : { from: current.from, to: day };
            });
            setHovered(undefined);
          }}
          onDayMouseEnter={(day, modifiers) => {
            if (!modifiers.disabled && draft?.from && !draft.to)
              setHovered(day);
          }}
          onDayFocus={(day, modifiers) => {
            if (!modifiers.disabled && draft?.from && !draft.to)
              setHovered(day);
          }}
          modifiers={{
            rangePreview: preview ?? [],
            rangePreviewEnd: preview ? hovered : [],
          }}
          modifiersClassNames={{
            rangePreview: "range-preview",
            rangePreviewEnd: "range-preview-end",
          }}
          numberOfMonths={wide ? 2 : 1}
          defaultMonth={defaultMonth}
          disabled={{ after: new Date() }}
          fixedWeeks
        />
      </div>
      <div className="date-actions">
        <span aria-live="polite">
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
    </>
  );

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop" />
        <Dialog.Content className="date-sheet" aria-describedby={undefined}>
          <div className="date-sheet-heading">
            <Dialog.Title>Reporting period</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close date range">
              <X size={20} />
            </Dialog.Close>
          </div>
          {calendar}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
