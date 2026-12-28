import type { ComponentProps } from "react";
import { roleSchema, type Role } from "@/shared/contract";
import { ROLE_LABELS } from "./role-labels";

export function RoleSelect({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<"select">, "value" | "onChange"> & {
  value: Role;
  onChange: (role: Role) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(roleSchema.parse(event.target.value))}
      className="h-10 rounded-sm border border-rule bg-page px-2 text-sm"
      {...props}
    >
      {roleSchema.options.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}
