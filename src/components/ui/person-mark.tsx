import type { User } from "@/shared/contract";

const COLORS = ["#8fd3f4", "#ffab8a", "#cdb8f7", "#f7afcc", "#b4e197"];

/** The color that stands for a person everywhere in the app. */
export function personColor(user: User) {
  const sum = [...user.id].reduce((total, char) => total + char.charCodeAt(0), 0);
  return COLORS[sum % COLORS.length];
}

/** Decorative: always show the name next to it as text. */
export function PersonMark({
  user,
  className = "size-8 text-sm",
}: {
  user: User;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={{ backgroundColor: personColor(user) }}
      className={`grid shrink-0 place-items-center rounded-full font-semibold text-ink ${className}`}
    >
      {user.name.charAt(0)}
    </span>
  );
}
