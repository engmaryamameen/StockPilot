import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

export type SortDirection = "asc" | "desc";
export type SortState<Field extends string> = {
  field: Field;
  direction: SortDirection;
};

export function nextSort<Field extends string>(
  current: SortState<Field>,
  field: Field,
): SortState<Field> {
  return {
    field,
    direction:
      current.field === field && current.direction === "asc" ? "desc" : "asc",
  };
}

export function SortableHeader<Field extends string>({
  label,
  field,
  sort,
  onSort,
  className,
}: {
  label: string;
  field: Field;
  sort: SortState<Field>;
  onSort: (field: Field) => void;
  className?: string;
}) {
  const active = sort.field === field;
  const Icon = !active
    ? ArrowUpDown
    : sort.direction === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <th
      className={className}
      scope="col"
      aria-sort={
        active
          ? sort.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button
        type="button"
        className={`table-sort${active ? " table-sort--active" : ""}`}
        onClick={() => onSort(field)}
        aria-label={`Sort by ${label.toLowerCase()}${active ? `, currently ${sort.direction === "asc" ? "ascending" : "descending"}` : ""}`}
      >
        <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
        <span>{label}</span>
      </button>
    </th>
  );
}
