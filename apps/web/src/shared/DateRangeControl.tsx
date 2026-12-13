import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  addMonths,
  CalendarMonth,
  dateKey,
  monthOf,
  parseDateKey,
} from "./CalendarMonth";
import { CalendarIcon } from "./icons";

const displayDate = (value: string) =>
  parseDateKey(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function initialMonths(from: string, to: string): [Date, Date] {
  const right = monthOf(parseDateKey(to));
  const first = monthOf(parseDateKey(from));
  return [first < right ? first : addMonths(right, -1), right];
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
  const [range, setRange] = useState({ start: from, end: to });
  const [preview, setPreview] = useState("");
  const [months, setMonths] = useState<[Date, Date]>(() =>
    initialMonths(from, to),
  );
  const today = dateKey(new Date());
  const currentMonth = monthOf(parseDateKey(today));

  useEffect(() => {
    const media = window.matchMedia("(min-width: 801px)");
    const update = () => {
      setOpen(false);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) {
      setRange({ start: from, end: to });
      setMonths(initialMonths(from, to));
      setPreview("");
    }
  }
  function apply(start: string, end: string) {
    onChange(start, end);
    setOpen(false);
  }
  function preset(days: number) {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days + 1);
    apply(dateKey(start), dateKey(end));
  }
  function select(date: string) {
    setRange((current) => {
      if (!current.start || current.end) return { start: date, end: "" };
      return date < current.start
        ? { start: date, end: current.start }
        : { start: current.start, end: date };
    });
    setPreview("");
  }
  function moveMonth(index: 0 | 1, delta: number) {
    setMonths((current) => {
      const next: [Date, Date] = [...current];
      next[index] = addMonths(next[index], delta);
      if (index === 0 && next[0] >= next[1]) next[1] = addMonths(next[0], 1);
      if (index === 1 && next[1] <= next[0]) next[0] = addMonths(next[1], -1);
      return next;
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="date-trigger"
          aria-label="Choose reporting date range"
        >
          <CalendarIcon size={18} aria-hidden="true" />
          <span>
            {displayDate(from)} – {displayDate(to)}
          </span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop" />
        <Dialog.Content className="date-sheet" aria-describedby={undefined}>
          <div className="date-sheet-heading">
            <Dialog.Title>Reporting period</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close date range">
              <X size={20} />
            </Dialog.Close>
          </div>
          <div className="date-sheet-body">
            <div className="date-presets" aria-label="Date range presets">
              <button type="button" onClick={() => preset(1)}>
                Today
              </button>
              <button type="button" onClick={() => preset(7)}>
                Last 7 days
              </button>
              <button type="button" onClick={() => preset(30)}>
                Last 30 days
              </button>
            </div>
            <div
              className="calendar-months"
              onMouseLeave={() => setPreview("")}
            >
              {months.map((month, index) => (
                <div
                  key={index}
                  className={index === 0 ? "calendar-first-month" : undefined}
                >
                  <CalendarMonth
                    month={month}
                    start={range.start}
                    end={range.end}
                    preview={preview}
                    today={today}
                    position={index === 0 ? "start" : "end"}
                    nextDisabled={
                      index === 0
                        ? addMonths(month, 1) >= currentMonth
                        : month >= currentMonth
                    }
                    onMove={(delta) => moveMonth(index as 0 | 1, delta)}
                    onSelect={select}
                    onPreview={(date) => {
                      if (range.start && !range.end) setPreview(date);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="date-actions">
            <span aria-live="polite">
              {range.start ? displayDate(range.start) : "Select a start date"}
              {range.end ? ` – ${displayDate(range.end)}` : ""}
            </span>
            <button
              type="button"
              className="primary"
              disabled={!range.start || !range.end}
              onClick={() => apply(range.start, range.end)}
            >
              Apply
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
