export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const parseDateKey = (value: string) => new Date(`${value}T12:00:00`);
export const monthOf = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), 1, 12);
export const addMonths = (month: Date, amount: number) =>
  new Date(month.getFullYear(), month.getMonth() + amount, 1, 12);

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

type Props = {
  month: Date;
  start: string;
  end: string;
  preview: string;
  today: string;
  position: "start" | "end";
  nextDisabled: boolean;
  onMove: (delta: number) => void;
  onSelect: (date: string) => void;
  onPreview: (date: string) => void;
};

export function CalendarMonth({
  month,
  start,
  end,
  preview,
  today,
  position,
  nextDisabled,
  onMove,
  onSelect,
  onPreview,
}: Props) {
  const title = month.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const firstDay = new Date(
    month.getFullYear(),
    month.getMonth(),
    1 - month.getDay(),
    12,
  );
  const days = Array.from(
    { length: 42 },
    (_, index) =>
      new Date(
        firstDay.getFullYear(),
        firstDay.getMonth(),
        firstDay.getDate() + index,
        12,
      ),
  );
  const lower = start && preview && !end && preview < start ? preview : start;
  const upper =
    end ||
    (start && preview && !end ? (preview < start ? start : preview) : "");

  return (
    <section className="calendar-month" aria-label={title}>
      <div className="calendar-month-header">
        <button
          type="button"
          className="calendar-nav"
          aria-label={`Previous month for ${position} calendar`}
          onClick={() => onMove(-1)}
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 21 21"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M13.4881 6.48812 12.25 5.25 7 10.5l5.25 5.25 1.2381-1.2381L9.47625 10.5z" />
          </svg>
        </button>
        <h3 aria-live="polite">{title}</h3>
        <button
          type="button"
          className="calendar-nav"
          aria-label={`Next month for ${position} calendar`}
          disabled={nextDisabled}
          onClick={() => onMove(1)}
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 21 21"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="m8.74997 5.25-1.23813 1.23813L11.5237 10.5l-4.01186 4.0119 1.23813 1.2381L14 10.5z" />
          </svg>
        </button>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">
        {weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-days">
        {days.map((day) => {
          const value = dateKey(day);
          const outside = day.getMonth() !== month.getMonth();
          const selected = !outside && (value === start || value === end);
          const inRange = Boolean(
            !outside && lower && upper && value > lower && value < upper,
          );
          return (
            <button
              key={value}
              type="button"
              className={`calendar-day${selected ? " is-selected" : ""}${inRange ? " in-range" : ""}${outside ? " is-outside" : ""}`}
              disabled={outside || value > today}
              aria-label={day.toLocaleDateString(undefined, {
                dateStyle: "full",
              })}
              aria-pressed={selected}
              onClick={() => onSelect(value)}
              onMouseEnter={() => onPreview(value)}
              onFocus={() => onPreview(value)}
            >
              {day.getDate()}
              {value === today && (
                <span className="calendar-today-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
