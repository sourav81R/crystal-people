"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

type Props = { name: string; email?: string; roleLabel: string; avatarUrl?: string | null; homeHref: string };

/** Top-right account menu: who is signed in, plus profile, home and sign out. */
export function UserMenu({ name, email, roleLabel, avatarUrl, homeHref }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const pathname = usePathname();

  // Close when the route changes (a menu link was followed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(false); }

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); buttonRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    // Move focus to the first item so keyboard users land inside the menu.
    rootRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onMenuKey = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div className="user-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="user-menu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar name={name} src={avatarUrl} size="sm" />
        <span className="user-menu-copy">
          <strong>{name}</strong>
          <small>{roleLabel}</small>
        </span>
        <ChevronDown size={16} className="user-menu-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="user-menu-panel" id={menuId} role="menu" aria-label="Account" onKeyDown={onMenuKey}>
          <div className="user-menu-head">
            <Avatar name={name} src={avatarUrl} />
            <span>
              <strong>{name}</strong>
              {email && <small>{email}</small>}
            </span>
          </div>
          <Link href="/profile" role="menuitem" className="user-menu-item">
            <UserRound size={17} aria-hidden="true" /> My profile
          </Link>
          <Link href={homeHref} role="menuitem" className="user-menu-item">
            <LayoutDashboard size={17} aria-hidden="true" /> Dashboard
          </Link>
          <div className="user-menu-sep" role="separator" />
          <form action="/auth/signout" method="post">
            <button type="submit" role="menuitem" className="user-menu-item danger">
              <LogOut size={17} aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
