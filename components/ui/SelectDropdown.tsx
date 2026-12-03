'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
  fontFamily?: string;
}

export interface SelectOptionGroup {
  label: string;
  options: SelectOption[];
}

interface SelectDropdownProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectOptionGroup[];
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  valueClassName?: string;
  optionClassName?: string;
  placeholder?: string;
}

export default function SelectDropdown({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  groups,
  size = 'md',
  disabled = false,
  className = '',
  valueClassName = '',
  optionClassName = '',
  placeholder = 'Select...',
}: SelectDropdownProps) {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
  } | null>(null);

  const allOptions = useMemo(() => {
    if (groups && groups.length > 0) {
      return groups.flatMap((g) => g.options);
    }
    return options || [];
  }, [groups, options]);

  const selectedOption = allOptions.find((o) => o.value === value);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedMenuHeight = Math.min(264, allOptions.length * 36 + (groups?.length || 0) * 28 + 16);
    const openUpward = spaceBelow < estimatedMenuHeight && rect.top > spaceBelow;
    const width = Math.max(rect.width, 160);
    const left = Math.min(rect.left, Math.max(8, window.innerWidth - width - 8));

    setMenuPos({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      openUpward,
    });
  }, [allOptions.length, groups?.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (allOptions.length === 0) return;
        const currentIndex = allOptions.findIndex((o) => o.value === value);
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const nextIndex =
          currentIndex < 0
            ? 0
            : (currentIndex + delta + allOptions.length) % allOptions.length;
        onChange(allOptions[nextIndex].value);
      }
    };

    const handleReposition = () => updatePosition();

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, allOptions, value, onChange, updatePosition]);

  const heightClass =
    size === 'sm' ? 'h-8 text-xs px-2.5' : size === 'lg' ? 'h-10 text-sm px-3' : 'h-9 text-xs px-2.5';

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const optionTextClass = size === 'lg' ? 'text-sm' : 'text-xs';

  const renderOptionButton = (opt: SelectOption) => {
    const isSelected = opt.value === value;
    return (
      <button
        key={opt.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        onClick={() => {
          onChange(opt.value);
          setOpen(false);
          triggerRef.current?.focus();
        }}
        className={`w-full px-2.5 py-2 text-left ${optionTextClass} rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          isSelected
            ? 'bg-brand-50 text-brand-800 font-semibold'
            : 'text-slate-700 hover:bg-slate-100/90 hover:text-slate-900'
        } ${optionClassName}`}
        style={opt.fontFamily ? { fontFamily: opt.fontFamily } : undefined}
      >
        <span className="truncate">{opt.label}</span>
        <span className="flex items-center gap-1.5 shrink-0">
          {opt.badge && (
            <span
              className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                isSelected
                  ? 'bg-brand-100 text-brand-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {opt.badge}
            </span>
          )}
          {isSelected && (
            <Check className="w-3.5 h-3.5 text-brand-600 shrink-0" aria-hidden="true" />
          )}
        </span>
      </button>
    );
  };

  const menuPortal =
    typeof document !== 'undefined' &&
    createPortal(
      <AnimatePresence>
        {open && menuPos && (
          <motion.div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            initial={{ opacity: 0, y: menuPos.openUpward ? 4 : -4, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: menuPos.openUpward ? 4 : -4, scale: 0.985 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              transform: menuPos.openUpward ? 'translateY(-100%)' : undefined,
            }}
            className="z-50 bg-white/98 backdrop-blur-md border border-slate-200/95 rounded-xl p-1.5 shadow-[0_16px_36px_-8px_rgba(15,23,42,0.2),0_4px_10px_-2px_rgba(15,23,42,0.08)] max-h-64 overflow-y-auto"
          >
            {groups && groups.length > 0 ? (
              <div className="space-y-1.5">
                {groups.map((group) => (
                  <div key={group.label}>
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {group.label}
                    </div>
                    <div className="space-y-0.5">
                      {group.options.map(renderOptionButton)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-0.5">
                {allOptions.map(renderOptionButton)}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    );

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={handleToggle}
        className={`w-full ${heightClass} flex items-center justify-between gap-2 text-left text-slate-900 bg-gradient-to-b from-white to-slate-50/75 border rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:border-brand-600 ${
          open
            ? 'border-brand-600 ring-2 ring-brand-600/20'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span
          className={`truncate ${valueClassName}`}
          style={
            selectedOption?.fontFamily
              ? { fontFamily: selectedOption.fontFamily }
              : undefined
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-brand-600' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {menuPortal}
    </div>
  );
}
