"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const CommandTerminal = dynamic(
  () => import("./command-terminal").then((m) => m.CommandTerminal),
  { ssr: false }
);

/**
 * <TerminalMount>
 *
 * Always-mounted, near-zero-weight controller for the command terminal:
 *  - ⌘K / Ctrl+K toggles it (and `~` when not typing, desktop only);
 *  - a global "open-terminal" event opens it (the header button sends it);
 *  - the heavy overlay only loads after the first open.
 */
export function TerminalMount() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const isTouchRef = useRef(false);

  useEffect(() => {
    isTouchRef.current = window.matchMedia("(hover: none)").matches;

    const openTerminal = () => {
      setHasOpened(true);
      setOpen(true);
    };

    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "k") {
        e.preventDefault();
        setOpen((v) => {
          if (!v) setHasOpened(true);
          return !v;
        });
        return;
      }
      if (k === "`" || k === "~") {
        const el = document.activeElement;
        const typing =
          el instanceof HTMLElement &&
          (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
        if (!typing && !isTouchRef.current) {
          e.preventDefault();
          openTerminal();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("open-terminal", openTerminal);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-terminal", openTerminal);
    };
  }, []);

  return hasOpened ? <CommandTerminal open={open} onClose={() => setOpen(false)} /> : null;
}
