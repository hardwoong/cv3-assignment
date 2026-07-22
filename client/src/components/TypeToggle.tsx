import type { ApiType } from "../types";

interface Props {
  value: ApiType;
  onChange: (type: ApiType) => void;
}

const OPTIONS: { value: ApiType; label: string }[] = [
  { value: "live", label: "라방" },
  { value: "homeshopping", label: "홈쇼핑" },
];

export default function TypeToggle({ value, onChange }: Props) {
  return (
    <div className="mb-4 flex gap-2">
      {OPTIONS.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={
              active
                ? "rounded-full border border-yellow-400 bg-yellow-400 px-4 py-1 text-sm font-medium"
                : "rounded-full border border-gray-300 bg-white px-4 py-1 text-sm text-gray-600"
            }
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
