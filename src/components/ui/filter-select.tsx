"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

/**
 * A dropdown whose list always stays on screen. Native <select> popups on
 * desktop browsers grow to fit the longest option from the box's left edge, so
 * in a narrow window they spill past the right edge; this one measures itself
 * and shifts left (or opens upwards) to fit.
 */
export function FilterSelect({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  /** Accessible name, e.g. "Filter by department". */
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [placement, setPlacement] = useState<{ x: number; up: boolean; maxHeight: number }>({ x: 0, up: false, maxHeight: 320 });
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    close();
  };

  // Measure before paint so the list never flashes off screen.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current || !listRef.current) return;
    const margin = 12;
    const trigger = buttonRef.current.getBoundingClientRect();
    const list = listRef.current.getBoundingClientRect();
    let x = 0;
    const overflowRight = trigger.left + list.width - (window.innerWidth - margin);
    if (overflowRight > 0) x = -overflowRight;
    if (trigger.left + x < margin) x = margin - trigger.left;
    const below = window.innerHeight - trigger.bottom - margin;
    const above = trigger.top - margin;
    const up = below < Math.min(list.height, 240) && above > below;
    setPlacement({ x, up, maxHeight: Math.max(160, Math.min(320, (up ? above : below) - 8)) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onResize = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // Keep the highlighted option in view while using the arrow keys.
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) { event.preventDefault(); openList(); }
      return;
    }
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(options.length - 1, i + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (event.key === "Home") { event.preventDefault(); setActive(0); }
    else if (event.key === "End") { event.preventDefault(); setActive(options.length - 1); }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(active); }
    else if (event.key === "Escape") { event.preventDefault(); close(); }
    else if (event.key === "Tab") close(false);
    else if (event.key.length === 1) {
      const start = (active + 1) % options.length;
      const order = [...options.slice(start), ...options.slice(0, start)];
      const hit = order.findIndex((o) => o.label.toLowerCase().startsWith(event.key.toLowerCase()));
      if (hit >= 0) setActive((start + hit) % options.length);
    }
  };

  return (
    <div className={cn("fselect", className)} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="fselect-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current?.label ?? ""}`}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
      >
        <span className="fselect-value">{current?.label}</span>
        <ChevronDown size={16} aria-hidden="true" className="fselect-chevron" />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          className={cn("fselect-list", placement.up && "up")}
          style={{ transform: `translateX(${placement.x}px)`, maxHeight: placement.maxHeight }}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={selected}
                className={cn("fselect-option", index === active && "active", selected && "selected")}
                onPointerEnter={() => setActive(index)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {selected && <Check size={16} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
