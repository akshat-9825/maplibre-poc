const ACTIVE_CLASSES = {
  neutral: "bg-neutral-800 text-white shadow-sm",
  accent: "bg-blue-600 text-white",
};

function SegmentedControl({
  options,
  value,
  onChange,
  variant = "neutral",
  fullWidth = false,
  divided = false,
  buttonClassName = "",
}) {
  return (
    <div
      className={`flex border border-neutral-800 ${
        divided
          ? "divide-x divide-neutral-800 overflow-hidden rounded-lg bg-neutral-950/90 shadow-md"
          : "rounded-lg bg-neutral-900 p-0.5"
      }`}
    >
      {options.map((option) => {
        const isActive = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            title={option.title}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.id)}
            className={`cursor-pointer transition ${
              divided ? "py-1.5 text-[11px] font-medium" : "rounded-md"
            } ${fullWidth ? "flex-1" : ""} ${
              isActive
                ? ACTIVE_CLASSES[variant]
                : "text-neutral-400 hover:text-neutral-200"
            } ${buttonClassName}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
