"use client";

import * as React from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { getCountries, getCountryCallingCode, type Country } from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import en from "react-phone-number-input/locale/en.json";
import { cn } from "@/lib/utils";

export const DEFAULT_COUNTRY = (process.env.NEXT_PUBLIC_DEFAULT_COUNTRY || "NP") as Country;

const labels = en as Record<string, string>;

export function countryName(code: Country) {
  return labels[code] ?? code;
}

/** Finds a country code from a stored country name (case-insensitive). */
export function countryFromName(name: string): Country | undefined {
  const n = name.trim().toLowerCase();
  return getCountries().find((c) => countryName(c).toLowerCase() === n);
}

interface Item {
  code: Country;
  name: string;
  dial: string;
}

/** All countries A–Z, with the store's default country pinned first. */
const ITEMS: Item[] = (() => {
  const all = getCountries()
    .map((code) => ({ code, name: countryName(code), dial: `+${getCountryCallingCode(code)}` }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const pinned = all.find((i) => i.code === DEFAULT_COUNTRY);
  return pinned ? [pinned, ...all.filter((i) => i !== pinned)] : all;
})();

export function Flag({ code, className }: { code?: Country; className?: string }) {
  const Svg = code ? flags[code] : undefined;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] bg-muted ring-1 ring-foreground/10 [&>svg]:size-full",
        className,
      )}
    >
      {Svg ? <Svg title="" /> : null}
    </span>
  );
}

interface CountryPickerProps {
  value?: Country;
  onChange: (country: Country) => void;
  onBlur?: () => void;
  /** Phone-field style: the trigger shows only the flag and dial code. */
  compact?: boolean;
  /** Show dial codes in the list. */
  showDialCode?: boolean;
  id?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  className?: string;
}

/** Searchable country dropdown with flags. */
export function CountryPicker({
  value,
  onChange,
  onBlur,
  compact,
  showDialCode = compact,
  id,
  disabled,
  "aria-invalid": invalid,
  className,
}: CountryPickerProps) {
  const autoId = React.useId();
  const listId = `${id ?? autoId}-list`;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const [dropUp, setDropUp] = React.useState(false);

  const selected = ITEMS.find((i) => i.code === value);

  const results = React.useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return ITEMS;
    return ITEMS.filter(
      (i) => i.name.toLowerCase().includes(q) || i.code.toLowerCase() === q || i.dial.slice(1).startsWith(q),
    );
  }, [query]);

  function openList() {
    if (disabled) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom;
      setDropUp(below < 340 && rect.top > below);
    }
    setQuery("");
    setActive(Math.max(0, ITEMS.findIndex((i) => i.code === value)));
    setOpen(true);
  }

  function close(refocus = true) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function choose(item: Item | undefined) {
    if (!item) return;
    onChange(item.code);
    close();
  }

  React.useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        close(false);
        onBlur?.();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onBlur]);

  React.useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(results.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Enter":
        e.preventDefault();
        choose(results[active]);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
    }
  }

  return (
    <div ref={rootRef} className={cn("relative", compact ? "shrink-0" : "w-full", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={selected ? `Country: ${selected.name}` : "Choose country"}
        data-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            openList();
          }
        }}
        className={cn(
          "flex items-center gap-2 text-left outline-none transition disabled:cursor-not-allowed disabled:opacity-50",
          compact
            ? "h-9 rounded-md pl-1.5 pr-1 text-base font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40"
            : cn(
                "h-11 w-full rounded-xl border border-input bg-card pl-3.5 pr-3 text-base font-medium text-foreground shadow-xs",
                "hover:border-foreground/35 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30",
                "data-invalid:border-destructive",
                open && "border-ring ring-[3px] ring-ring/30",
              ),
        )}
      >
        <Flag code={selected?.code} />
        {compact ? (
          <span className="tabular-nums">{selected?.dial ?? "+"}</span>
        ) : (
          <span className={cn("flex-1 truncate", !selected && "text-muted-foreground")}>
            {selected?.name ?? "Select country"}
          </span>
        )}
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180 text-foreground",
          )}
        />
      </button>

      {open ? (
        <div
          className={cn(
            "animate-pop-in absolute left-0 z-50 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg shadow-foreground/10",
            compact ? "w-72 max-w-[calc(100vw-2rem)]" : "w-full min-w-64",
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5",
            compact && (dropUp ? "mb-2.5" : "mt-2.5"),
            compact && "-ml-1.5",
          )}
        >
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKeyDown}
              placeholder="Search country or code"
              aria-controls={listId}
              aria-activedescendant={results[active] ? `${listId}-${results[active].code}` : undefined}
              className="h-11 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ul ref={listRef} id={listId} role="listbox" className="max-h-64 overflow-y-auto overscroll-contain p-1">
            {results.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">No country found</li>
            ) : (
              results.map((item, i) => {
                const isSelected = item.code === value;
                return (
                  <li
                    key={item.code}
                    id={`${listId}-${item.code}`}
                    data-index={i}
                    role="option"
                    aria-selected={isSelected}
                    onPointerMove={() => setActive(i)}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => choose(item)}
                    className={cn(
                      "flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[0.9375rem] transition-colors",
                      i === active && "bg-accent text-accent-foreground",
                      isSelected && "font-semibold text-primary",
                    )}
                  >
                    <Flag code={item.code} />
                    <span className="flex-1 truncate">{item.name}</span>
                    {showDialCode ? (
                      <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{item.dial}</span>
                    ) : null}
                    <Check aria-hidden className={cn("size-4 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** Adapter for react-phone-number-input's `countrySelectComponent` prop. */
export function PhoneCountrySelect({
  value,
  onChange,
  disabled,
  readOnly,
}: {
  value?: Country;
  onChange: (country?: Country) => void;
  disabled?: boolean;
  readOnly?: boolean;
}) {
  return (
    <>
      <CountryPicker compact value={value} onChange={onChange} disabled={disabled || readOnly} />
      <span aria-hidden className="h-5 w-px shrink-0 bg-border" />
    </>
  );
}
