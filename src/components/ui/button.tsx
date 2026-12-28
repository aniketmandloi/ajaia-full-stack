import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-blade text-ink hover:bg-blade-light",
  secondary: "border border-rule hover:border-accent hover:bg-hover",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`h-10 rounded-md px-4 text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
