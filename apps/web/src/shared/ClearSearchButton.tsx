import { X } from "lucide-react";

export function ClearSearchButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="clear-search-button" onClick={onClick}>
      <X size={15} aria-hidden="true" />
      Clear search
    </button>
  );
}
