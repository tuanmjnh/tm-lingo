'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string | number;
  onChange: (value: string) => void;
  /** Explicit options; alternatively pass <option> / <optgroup> children. */
  options?: SelectOption[];
  children?: React.ReactNode;
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  id?: string;
  name?: string;
  /** Layout classes for the wrapper (width, flex, grid placement). */
  className?: string;
  /** Extra classes for the trigger itself. */
  triggerClassName?: string;
  searchable?: boolean;
  labels?: { search?: string; empty?: string };
  'aria-label'?: string;
}

interface OptionGroup {
  label?: string;
  options: SelectOption[];
}

function optionText(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  return (Array.isArray(children) ? children : [children])
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child);
      if (child && typeof child === 'object' && 'props' in child) {
        return optionText((child as { props: { children?: React.ReactNode } }).props.children);
      }
      return '';
    })
    .join('');
}

function readGroups(children: React.ReactNode): OptionGroup[] {
  const groups: OptionGroup[] = [];
  (Array.isArray(children) ? children.flat() : [children]).forEach((child) => {
    if (!child || typeof child !== 'object' || !('type' in child)) return;
    const element = child as React.ReactElement<{
      value?: string | number;
      disabled?: boolean;
      label?: string;
      children?: React.ReactNode;
    }>;
    if (element.type === 'option') {
      const label = optionText(element.props.children);
      const value =
        element.props.value !== undefined ? String(element.props.value) : label;
      groups.push({ options: [{ value, label: label || value, disabled: element.props.disabled }] });
      return;
    }
    if (element.type === 'optgroup') {
      const inner = readGroups(element.props.children).flatMap((group) => group.options);
      groups.push({ label: element.props.label ?? '', options: inner });
      return;
    }
    if (typeof element.type === 'symbol') {
      groups.push(...readGroups(element.props.children));
    }
  });
  return groups;
}

const SIZE_CLASS = { sm: 'field-sm', md: '', lg: 'field-lg' } as const;

export function Select({
  value,
  onChange,
  options,
  children,
  placeholder = '—',
  size = 'md',
  disabled,
  id,
  name,
  className,
  triggerClassName,
  searchable = false,
  labels,
  'aria-label': ariaLabel,
}: SelectProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0, up: false });

  useEffect(() => setMounted(true), []);

  const groups = useMemo<OptionGroup[]>(
    () => (options ? [{ options }] : readGroups(children)),
    [options, children]
  );

  const allOptions = useMemo(() => groups.flatMap((group) => group.options), [groups]);
  const currentValue = String(value ?? '');
  const selected = allOptions.find((option) => option.value === currentValue);

  const needle = query.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!needle) return groups;
    return groups
      .map((group) => ({
        ...group,
        options: group.options.filter((option) => option.label.toLowerCase().includes(needle)),
      }))
      .filter((group) => group.options.length > 0);
  }, [groups, needle]);

  const visibleOptions = useMemo(
    () => visibleGroups.flatMap((group) => group.options),
    [visibleGroups]
  );

  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const up = spaceBelow < 280 && rect.top > spaceBelow;
    setPosition({
      top: up ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(Math.max(8, rect.left), window.innerWidth - rect.width - 8),
      width: rect.width,
      up,
    });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    measure();
    setActiveIndex(Math.max(0, allOptions.findIndex((option) => option.value === currentValue)));
    const frame = requestAnimationFrame(() => {
      (searchable ? searchRef.current : menuRef.current)?.focus();
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
      setQuery('');
    };
    const onReflow = () => measure();
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', onReflow);
    window.addEventListener('scroll', onReflow, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', onReflow);
      window.removeEventListener('scroll', onReflow, true);
    };
  }, [measure, open]);

  const commit = (option: SelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    close();
  };

  const move = (delta: number) => {
    if (visibleOptions.length === 0) return;
    let next = activeIndex;
    for (let step = 0; step < visibleOptions.length; step++) {
      next = (next + delta + visibleOptions.length) % visibleOptions.length;
      if (!visibleOptions[next]?.disabled) break;
    }
    setActiveIndex(next);
  };

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : visibleOptions.length - 1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = visibleOptions[activeIndex];
      if (option) commit(option);
    }
  };

  const triggerLabel = selected?.label ?? currentValue;
  let flatIndex = -1;

  const menu =
    open && mounted
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-activedescendant={
              visibleOptions[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined
            }
            onKeyDown={onMenuKeyDown}
            style={{
              position: 'fixed',
              top: position.top,
              left: position.left,
              width: position.width,
              transform: position.up ? 'translateY(-100%)' : undefined,
            }}
            className="z-[80] max-h-64 min-w-[8rem] overflow-y-auto rounded-[var(--field-radius)] border border-hairline-strong glass-strong shadow-overlay p-1 outline-none"
          >
            {searchable && (
              <div className="sticky top-0 -mx-1 -mt-1 mb-1 border-b border-hairline bg-[var(--glass-strong)] p-1.5 backdrop-blur">
                <Search
                  className="pointer-events-none absolute left-4 top-4 h-3.5 w-3.5 text-subtle"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(event) => {
                    if (['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
                      onMenuKeyDown(event);
                    }
                  }}
                  placeholder={labels?.search ?? 'Tìm kiếm…'}
                  aria-label={labels?.search ?? 'Tìm kiếm…'}
                  className="field field-sm field-icon"
                />
              </div>
            )}

            {visibleOptions.length === 0 && (
              <p className="px-3 py-2 text-xs text-muted">{labels?.empty ?? 'Không có lựa chọn'}</p>
            )}

            {visibleGroups.map((group, groupIndex) => (
              <div key={`${group.label ?? 'group'}-${groupIndex}`} role="group" aria-label={group.label || undefined}>
                {group.label && (
                  <p className="px-2.5 pt-2 pb-1 text-[10px] font-semibold tracking-wide text-subtle uppercase">
                    {group.label}
                  </p>
                )}
                {group.options.map((option) => {
                  flatIndex += 1;
                  const index = flatIndex;
                  const isSelected = option.value === currentValue;
                  return (
                    <button
                      key={`${option.value}-${index}`}
                      id={`${listboxId}-option-${index}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={option.disabled}
                      onPointerEnter={() => setActiveIndex(index)}
                      onClick={() => commit(option)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        index === activeIndex ? 'bg-accent-soft text-strong' : 'text-muted hover:text-strong'
                      } ${isSelected ? 'font-semibold text-accent' : ''}`}
                    >
                      <span className="min-w-0 truncate">{option.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>,
          document.body
        )
      : null;

  return (
    <div className={className}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={`field flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 text-left ${SIZE_CLASS[size]} ${triggerClassName ?? ''}`}
      >
        <span className={`min-w-0 truncate ${triggerLabel ? 'text-strong' : 'text-subtle'}`}>
          {triggerLabel || placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-subtle transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {name && <input type="hidden" name={name} value={currentValue} />}
      {menu}
    </div>
  );
}
