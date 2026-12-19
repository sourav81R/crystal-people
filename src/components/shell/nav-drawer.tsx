"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The sidebar is fixed on desktop. On phones and small tablets it becomes a
 * slide-in drawer, opened by the three-line button in the top bar.
 */
type DrawerState = { open: boolean; setOpen: (open: boolean) => void; toggleRef: React.RefObject<HTMLButtonElement | null> };
const DrawerContext = createContext<DrawerState | null>(null);
const MOBILE = "(max-width: 820px)";

function useDrawer() {
  const ctx = useContext(DrawerContext);
  if (!ctx) throw new Error("Nav drawer parts must sit inside <NavDrawerProvider>.");
  return ctx;
}

export function NavDrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpenState] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const setOpen = useCallback((next: boolean) => {
    setOpenState(next);
    if (!next) toggleRef.current?.focus({ preventScroll: true });
  }, []);

  // Following a link closes the drawer.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpenState(false); }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    // Growing the window to desktop size while open: just close it.
    const media = window.matchMedia(MOBILE);
    const onMedia = () => { if (!media.matches) setOpenState(false); };
    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onMedia);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind should not scroll
    return () => {
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onMedia);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, setOpen]);

  return <DrawerContext.Provider value={{ open, setOpen, toggleRef }}>{children}</DrawerContext.Provider>;
}

export function NavDrawerToggle() {
  const { open, setOpen, toggleRef } = useDrawer();
  return (
    <button
      ref={toggleRef}
      type="button"
      className="nav-toggle"
      aria-label="Open menu"
      aria-expanded={open}
      aria-controls="app-sidebar"
      onClick={() => setOpen(!open)}
    >
      <Menu size={22} aria-hidden="true" />
    </button>
  );
}

export function NavDrawer({ label, children }: { label: string; children: React.ReactNode }) {
  const { open, setOpen } = useDrawer();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <>
      <aside id="app-sidebar" className={cn("sidebar", open && "is-open")} aria-label={label}>
        <button ref={closeRef} type="button" className="drawer-close" aria-label="Close menu" onClick={() => setOpen(false)}>
          <X size={20} aria-hidden="true" />
        </button>
        {children}
      </aside>
      <div className={cn("drawer-backdrop", open && "is-open")} aria-hidden="true" onClick={() => setOpen(false)} />
    </>
  );
}
