import { X } from "lucide-react";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterField {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

interface FilterBarProps {
  filters: FilterField[];
  onClear: () => void;
}

export function FilterBar({ filters, onClear }: FilterBarProps) {
  const hasActiveFilter = filters.some((f) => f.value !== "");

  return (
    <div className="flex flex-wrap items-end gap-3 bg-white border rounded-lg px-4 py-3">
      {filters.map((filter) => (
        <div key={filter.id} className="flex flex-col gap-1 min-w-[140px]">
          <label className="text-xs font-medium text-gray-500">{filter.label}</label>
          <select
            value={filter.value}
            onChange={(e) => filter.onChange(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-md bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All</option>
            {filter.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      ))}

      {hasActiveFilter && (
        <button
          type="button"
          onClick={onClear}
          className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors self-end"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>
      )}
    </div>
  );
}
