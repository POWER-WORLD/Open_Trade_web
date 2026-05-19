'use client';

import type { InputHTMLAttributes } from 'react';
import { Search } from 'lucide-react';
import { ADMIN_FIELD_CLASS } from '@/lib/adminTheme';

interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  className?: string;
  inputClassName?: string;
}

export function SearchField({ className = '', inputClassName = '', ...props }: SearchFieldProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
      <input {...props} className={`${ADMIN_FIELD_CLASS} pl-9 ${inputClassName}`} />
    </div>
  );
}
