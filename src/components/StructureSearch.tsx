import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';
import { dotColor } from '../data/layerColors';
import { searchStructures, type SearchResult } from '../lib/search';

interface StructureSearchProps {
  onSelect: (result: SearchResult) => void;
}

interface SearchFieldProps extends StructureSearchProps {
  inputRef: React.RefObject<HTMLInputElement>;
  /** Phone: the field fills the top bar until this is called */
  onClose?: () => void;
}

const SearchField: React.FC<SearchFieldProps> = ({ inputRef, onSelect, onClose }) => {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchStructures(query), [query]);
  const showList = open && query.trim() !== '';
  const large = onClose !== undefined;

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const close = () => {
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
    onClose?.();
  };

  const choose = (result: SearchResult | undefined) => {
    if (!result) return;
    close();
    onSelect(result);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Enter confirms a suggestion while composing Japanese, Chinese or Korean text
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      close();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[active]);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length > 0) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    }
  };

  return (
    <div className="relative flex-1 min-w-0">
      <Search className="w-4 h-4 text-atlas-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search any structure"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results.length > 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder="Search any structure"
        className={`w-full rounded-md border border-atlas-border bg-atlas-panel pl-8 pr-9 text-atlas-ink placeholder:text-atlas-muted focus:outline-none focus:border-atlas-ochre focus:ring-1 focus:ring-atlas-ochre ${
          large ? 'h-9 text-base' : 'h-8 text-[13px]'
        }`}
      />
      {query ? (
        <button
          type="button"
          // Keeps the focus in the field
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-atlas-muted hover:text-atlas-ink"
          aria-label="Clear search"
        >
          <X className="w-4 h-4" />
        </button>
      ) : (
        !large && (
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-atlas-border bg-atlas-panelSoft px-1.5 font-mono text-[11px] leading-[18px] text-atlas-muted">
            /
          </kbd>
        )
      )}

      <ul
        id={listId}
        ref={listRef}
        role="listbox"
        aria-label="Search results"
        hidden={!showList || results.length === 0}
        className="atlas-scroll absolute left-0 right-0 top-full mt-1.5 max-h-[min(22rem,50dvh)] overflow-y-auto rounded-lg border border-atlas-border bg-atlas-panel shadow-lg divide-y divide-atlas-border/60"
      >
        {showList &&
          results.map((r, i) => (
            <li
              key={r.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // Keeps the focus in the field, so the list is still there when the click lands
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => setActive(i)}
              onClick={() => choose(r)}
              className={`flex cursor-pointer items-center gap-2.5 px-3 py-2 ${i === active ? 'bg-atlas-panelSoft' : ''}`}
            >
              <span
                aria-hidden="true"
                className="w-2 h-2 shrink-0 rounded-full border border-atlas-muted/40"
                style={r.layer ? { backgroundColor: dotColor(r.layer, r.label), borderColor: 'transparent' } : undefined}
              />
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-atlas-ink">{r.label}</span>
                <span className="block text-xs text-atlas-muted">{r.sublabel}</span>
              </span>
            </li>
          ))}
      </ul>
      <div role="status">
        {showList && results.length === 0 && (
          <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg border border-atlas-border bg-atlas-panel px-3 py-2.5 text-[13px] text-atlas-muted shadow-lg">
            Nothing found for “{query.trim()}”. Try another name for it.
          </div>
        )}
      </div>
    </div>
  );
};

/** Desktop: a field in the top bar, focused with the / key. */
export const TopBarSearch: React.FC<StructureSearchProps> = ({ onSelect }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target instanceof HTMLInputElement && target.type !== 'range') return;
      if (target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT') return;
      if (document.querySelector('[role="dialog"]') || !inputRef.current?.offsetParent) return;
      e.preventDefault();
      inputRef.current.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="hidden md:flex flex-1 max-w-[420px] mx-3">
      <SearchField inputRef={inputRef} onSelect={onSelect} />
    </div>
  );
};

/** Phone: an icon that opens the field across the whole top bar. */
export const PhoneSearch: React.FC<StructureSearchProps> = ({ onSelect }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <div className="flex md:hidden">
      <button
        type="button"
        // Focusing inside the tap is what makes iPhones show the keyboard, so the field is always there
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        aria-label="Search any structure"
        className="inline-flex items-center px-2 py-1 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink"
      >
        <Search className="w-3.5 h-3.5" />
      </button>
      <div
        className={`absolute inset-0 z-10 flex items-center gap-1 bg-atlas-panel pl-1 pr-3 ${open ? '' : 'pointer-events-none opacity-0'}`}
        onFocus={() => setOpen(true)}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => setOpen(false)}
          aria-label="Close search"
          className="p-2 text-atlas-muted hover:text-atlas-ink"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <SearchField inputRef={inputRef} onSelect={onSelect} onClose={() => setOpen(false)} />
      </div>
    </div>
  );
};
