import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-accent text-white hover:bg-ink",
  secondary: "border border-rule bg-page hover:border-accent",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`h-10 rounded-sm px-4 text-sm font-medium disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
