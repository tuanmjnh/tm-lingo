'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { CornerDownLeft, Search } from 'lucide-react';

export interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  /** Extra text matched by the search field (route, synonyms…). */
  keywords?: string;
  icon?: ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteGroup {
  label: string;
  items: CommandPaletteItem[];
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: CommandPaletteGroup[];
  placeholder?: string;
  emptyLabel?: string;
  footerHint?: string;
  ariaLabel?: string;
  closeLabel?: string;
}

/**
 * Quick-jump palette (AGENTS.md §6): portal dialog opened with ⌘K / Ctrl+K,
 * closed with Esc or a backdrop click, arrow keys + Enter to run an item.
 */
export function CommandPalette({
  open,
  onOpenChange,
  groups,
  placeholder = 'Search…',
  emptyLabel = 'No results',
  footerHint = '↑↓ to move · ↵ to select · Esc to close',
  ariaLabel = 'Command palette',
  closeLabel = 'Close',
}: CommandPaletteProps) {
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenChange(!open);
        return;
      }
      if (event.key === 'Escape' && open) {
        event.stopPropagation();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const filteredGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return groups.filter((group) => group.items.length > 0);
    return groups
      .map((group) => ({
        label: group.label,
        items: group.items.filter((item) =>
          `${item.label} ${item.description ?? ''} ${item.keywords ?? ''}`
            .toLowerCase()
            .includes(needle)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, query]);

  const flatItems = useMemo(
    () => filteredGroups.flatMap((group) => group.items),
    [filteredGroups]
  );

  useEffect(() => {
    if (activeIndex > flatItems.length - 1) {
      setActiveIndex(Math.max(0, flatItems.length - 1));
    }
  }, [activeIndex, flatItems.length]);

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, flatItems.length]);

  const runItem = useCallback(
    (item: CommandPaletteItem) => {
      onOpenChange(false);
      item.onSelect();
    },
    [onOpenChange]
  );

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (flatItems.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % flatItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + flatItems.length) % flatItems.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = flatItems[activeIndex];
      if (item) runItem(item);
    }
  };

  if (!mounted || !open) return null;

  let runningIndex = -1;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center p-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div
        className="fixed inset-0 scrim backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        className="relative z-10 w-full max-w-lg surface-base rounded-2xl border border-hairline shadow-overlay overflow-hidden"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-hairline">
          <Search className="w-4 h-4 text-subtle shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder={placeholder}
            maxLength={80}
            aria-label={ariaLabel}
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-strong placeholder:text-subtle"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label={closeLabel}
            className="text-[10px] font-semibold text-subtle border border-hairline rounded px-1.5 py-0.5 hover:text-strong cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div ref={listRef} role="listbox" aria-label={ariaLabel} className="max-h-[52vh] overflow-y-auto p-1.5">
          {flatItems.length === 0 ? (
            <p className="px-2.5 py-6 text-center text-xs text-muted">{emptyLabel}</p>
          ) : (
            filteredGroups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label}>
                <p className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-subtle">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  runningIndex += 1;
                  const index = runningIndex;
                  const active = index === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-active={active ? 'true' : 'false'}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => runItem(item)}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        active ? 'bg-accent-soft text-accent' : 'text-strong hover:bg-surface'
                      }`}
                    >
                      {item.icon && (
                        <span className="shrink-0" aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold truncate">
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="block text-[11px] text-muted truncate">
                            {item.description}
                          </span>
                        )}
                      </span>
                      {active && (
                        <CornerDownLeft
                          className="w-3 h-3 shrink-0 opacity-70"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <p className="px-3.5 py-2 border-t border-hairline text-[10px] text-subtle">
          {footerHint}
        </p>
      </div>
    </div>,
    document.body
  );
}
