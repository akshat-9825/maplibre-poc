const VARIANT_CLASSES = {
  primary: "bg-blue-600 text-white hover:bg-blue-500",
  secondary:
    "border border-neutral-700 bg-neutral-900 text-neutral-100 hover:bg-neutral-800",
  ghost:
    "text-neutral-400 hover:text-white bg-transparent hover:bg-neutral-800/60",
  dangerOutline:
    "border border-red-500/60 bg-neutral-900 text-red-500 hover:bg-red-500/10",
};

const SIZE_CLASSES = {
  xs: "px-2 py-1 text-[11px]",
  sm: "px-2.5 py-1 text-xs",
  md: "px-4 py-2 text-xs",
  icon: "h-7 w-7",
};

function Button({
  variant = "secondary",
  size = "sm",
  className = "",
  type = "button",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
