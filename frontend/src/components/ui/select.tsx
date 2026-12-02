"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  /** Nesting level, used to indent subcategories. */
  depth?: number;
  /** Small muted text after the label, e.g. "hidden". */
  note?: string;
}

interface SelectProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Extra classes for the trigger button, e.g. a pill shape in toolbars. */
  triggerClassName?: string;
  /** Text before the selected label, e.g. "Sort:". */
  prefix?: string;
  /** Which edge the list lines up with. */
  align?: "start" | "end";
  "aria-invalid"?: boolean;
}

/** Styled dropdown that replaces the browser <select> (whose list can't be styled). */
export function Select({
  id,
  name,
  value,
  onChange,
  onBlur,
  options,
  placeholder = "Select…",
  disabled,
  className,
  triggerClassName,
  prefix,
  align = "start",
  "aria-invalid": invalid,
}: SelectProps) {
  const autoId = React.useId();
  const listId = `${id ?? autoId}-list`;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const [open, setOpen] = React.useState(false);
  const [dropUp, setDropUp] = React.useState(false);
  const [active, setActive] = React.useState(-1);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  function openList() {
    if (disabled) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom;
      setDropUp(below < 280 && rect.top > below);
    }
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function close() {
    setOpen(false);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    close();
  }

  // Close on outside click.
  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        close();
        onBlur?.();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onBlur]);

  // Keep the highlighted option in view.
  React.useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(options.length - 1, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close();
        break;
      default:
        // Type-ahead: jump to the next option starting with the typed letter.
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const key = e.key.toLowerCase();
          const n = options.length;
          for (let step = 1; step <= n; step++) {
            const i = (active + step) % n;
            if (options[i].label.toLowerCase().startsWith(key)) {
              setActive(i);
              break;
            }
          }
        }
    }
  }

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (!open) onBlur?.();
        }}
        className={cn(
          "flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-input bg-card pl-3.5 pr-3 text-left text-base font-medium text-foreground shadow-xs transition outline-none",
          "hover:border-foreground/35 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30",
          "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20",
          open && "border-ring ring-[3px] ring-ring/30",
          triggerClassName,
        )}
      >
        <span className={cn("truncate", !selected && "text-muted-foreground")}>
          {prefix ? <span className="mr-1 font-normal text-muted-foreground">{prefix}</span> : null}
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180 text-foreground",
          )}
        />
      </button>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          className={cn(
            "absolute z-50 max-h-72 w-full min-w-52 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg shadow-foreground/10",
            "animate-pop-in",
            align === "end" ? "right-0" : "left-0",
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5",
          )}
        >
          {options.map((o, i) => {
            const isSelected = o.value === value;
            const depth = o.depth ?? 0;
            return (
              <li
                key={o.value || `__empty-${i}`}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onPointerMove={() => setActive(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                style={{ paddingLeft: `${0.625 + depth * 0.875}rem` }}
                className={cn(
                  "flex cursor-pointer select-none items-center gap-2 rounded-xl py-2.5 pr-2.5 text-[0.9375rem] transition-colors",
                  i === active && "bg-accent text-accent-foreground",
                  isSelected && "font-semibold text-primary",
                  depth > 0 && !isSelected && "text-foreground/90",
                )}
              >
                {depth > 0 ? (
                  <span aria-hidden className="h-px w-2 shrink-0 bg-muted-foreground/50" />
                ) : null}
                <span className="flex-1 truncate">{o.label}</span>
                {o.note ? <span className="shrink-0 text-sm font-normal text-muted-foreground">{o.note}</span> : null}
                <Check aria-hidden className={cn("size-4 shrink-0", isSelected ? "opacity-100" : "opacity-0")} />
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
