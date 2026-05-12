"use client";

import type { OpsRole } from "@/types/auth";
import { roleOptions } from "@/features/auth/roles";
import RoleCard from "@/components/auth/RoleCard";

interface RoleSelectorProps {
  value: OpsRole;
  onChange: (role: OpsRole) => void;
}

export default function RoleSelector({ value, onChange }: RoleSelectorProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {roleOptions.map((option) => (
        <RoleCard
          key={option.role}
          selected={value === option.role}
          label={option.label}
          description={option.description}
          focus={option.focus}
          onClick={() => onChange(option.role)}
        />
      ))}
    </div>
  );
}
