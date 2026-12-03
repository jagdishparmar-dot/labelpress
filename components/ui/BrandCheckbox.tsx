'use client';

import React from 'react';
import { Check } from 'lucide-react';

interface BrandCheckboxProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: React.ReactNode;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
}

export default function BrandCheckbox({
  id,
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
  labelClassName = 'text-xs font-medium text-slate-700',
}: BrandCheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={`group inline-flex items-center gap-2 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      <span className="relative inline-flex items-center justify-center shrink-0">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`w-[18px] h-[18px] rounded-[5px] flex items-center justify-center transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-1 ${
            checked
              ? 'bg-gradient-to-b from-brand-500 to-brand-600 border border-brand-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_5px_-1px_rgba(200,52,13,0.38)]'
              : 'bg-gradient-to-b from-white to-slate-50 border border-slate-300 shadow-[inset_0_1px_1px_rgba(15,23,42,0.05)] group-hover:border-brand-400'
          }`}
        >
          <Check
            className={`w-3 h-3 text-white transition-all duration-150 ${
              checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
            strokeWidth={3}
          />
        </span>
      </span>
      <span className={labelClassName}>{label}</span>
    </label>
  );
}
