"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LiquidPill } from "@/components/motion/liquid-pill";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import {
  commands,
  resolve,
  complete,
  suggest,
  cwdPath,
  findProject,
  type CommandResultLine,
  type Tone,
} from "@/lib/terminal/commands";
import { cn } from "@/lib/utils";

/**
 * <CommandTerminal> — the portfolio's summonable REPL.
 *
 * Void-surfaced overlay, mono type. A real command interpreter (not a fake
 * dashboard): navigate the site, open links, hit easter eggs. Rendered only
 * after the first open (lazy) by <TerminalMount>. createPortal → body, so
 * it sits above content but below the route-transition curtain.
 */

type Entry =
  | { kind: "input"; text: string; path: string }
  /** `instant` once the reader skips ahead (any key or click): shown in full. */
  | { kind: "output"; lines: CommandResultLine[]; instant?: boolean };

const PROMPT_HOST = "shashank@portfolio";
// Quick enough that it reads as output arriving, not a performance; and any
// key or click skips the rest.
const TYPE_WORD_MS = 16;
const TYPE_LINE_PAUSE_MS = 28;

/** One-tap starters, so mouse and trackpad readers can use it too. */
const QUICK = ["help", "curl /api/me", "career", "status", "ls"];

const toneClass: Record<Tone, string> = {
  normal: "text-[var(--bone)]",
  muted: "text-[var(--bone-3)]",
  signal: "text-[var(--signal)]",
  success: "text-[#7FB08A]",
  error: "text-[#D9704F]",
};

const BANNER: CommandResultLine[] = [
  { kind: "text", text: "This whole portfolio, as a terminal.", tone: "normal" },
  { kind: "text", text: "Type 'help', or tap a command below.", tone: "muted" },
];

// Once the visitor has actually run a command (in any prior session), the
// intro banner is noise — a real shell doesn't re-explain itself. We remember
// that in localStorage and open to a clean prompt on every load thereafter.
const CHATTED_KEY = "term-chatted";

function hasChattedBefore(): boolean {
  try {
    return localStorage.getItem(CHATTED_KEY) === "1";
  } catch {
    return false;
  }
}

export function CommandTerminal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();

  // Returning visitors (have run a command before) open to a clean prompt;
  // first-timers get the one-time intro banner. ssr:false on this component
  // means the localStorage read is client-only — no hydration mismatch.
  const [entries, setEntries] = useState<Entry[]>(() =>
    hasChattedBefore() ? [] : [{ kind: "output", lines: BANNER }]
  );
  const [value, setValue] = useState("");
  const [chip, setChip] = useState<number | null>(null);
  // Current working "directory" — a project id, or null at ~ (root). Drives the
  // Linux-style prompt path and cd/open/pwd behaviour.
  const [cwd, setCwd] = useState<string | null>(null);
  // Commands typed this visit, newest first (↑ walks back through them).
  const [history, setHistory] = useState<string[]>([]);
  const histIdxRef = useRef<number>(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<Element | null>(null);
  const lastPathRef = useRef(pathname);

  // Fresh terminal per route. This component is mounted once in the root
  // layout, so without this its scrollback would trail you across pages — you
  // navigate /about → /log, reopen, and you're staring at the old `help` dump
  // and a stale `cd` from the previous page. On a real route change we wipe the
  // visible session (scrollback, working dir, half-typed input) while keeping
  // the ↑ command history. Same-page open/close still preserves the session.
  useEffect(() => {
    if (lastPathRef.current === pathname) return;
    lastPathRef.current = pathname;
    setEntries([]);
    setCwd(null);
    setValue("");
    histIdxRef.current = -1;
  }, [pathname]);

  // Fish-style ghost: the dim remainder of the suggested line, rendered
  // inline after the caret. Accept with → (caret at end) or Tab.
  const ghost = useMemo(() => {
    const s = suggest(value, history);
    return s && s.startsWith(value) && s.length > value.length
      ? s.slice(value.length)
      : null;
  }, [value, history]);

  // Finish any output still typing itself out.
  const skipTyping = useCallback(
    () =>
      setEntries((e) =>
        e.some((x) => x.kind === "output" && !x.instant)
          ? e.map((x) => (x.kind === "output" && !x.instant ? { ...x, instant: true } : x))
          : e
      ),
    []
  );

  const print = useCallback(
    (lines: CommandResultLine[]) =>
      setEntries((e) => [...e, { kind: "output", lines }]),
    []
  );
  const clear = useCallback(() => setEntries([]), []);

    const navigate = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router]
  );

  const openExternal = useCallback((href: string) => {
    window.open(href, "_blank", "noopener,noreferrer");
  }, []);

  const submit = useCallback(
    (raw: string) => {
      const line = raw.trim();
      setEntries((e) => [...e, { kind: "input", text: line, path: cwdPath(cwd) }]);
      if (line) {
        setHistory((h) => [line, ...h.filter((x) => x !== line)].slice(0, 50));
        // They've "had a chat" — skip the intro banner on future loads.
        try {
          localStorage.setItem(CHATTED_KEY, "1");
        } catch {}
      }
      histIdxRef.current = -1;

      if (!line) return;
      const { cmd, args } = resolve(line);
      if (!cmd) {
        print([
          {
            kind: "text",
            text: `command not found: ${line.split(/\s+/)[0]} — try 'help'`,
            tone: "error",
          },
        ]);
        return;
      }
      cmd.run({
        args,
        raw: line,
        navigate,
        openExternal,
        clear,
        print,
        registry: commands,
        cwd,
        setCwd,
      });
    },
    [navigate, openExternal, clear, print, cwd]
  );

  // ── open/close lifecycle: focus, scroll-lock, restore ──────────────────
  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(id);
      (restoreFocusRef.current as HTMLElement | null)?.focus?.();
    };
  }, [open]);

  // Keep focus inside the panel while open (lightweight trap).
  useEffect(() => {
    if (!open) return;
    const onFocusIn = (e: FocusEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        inputRef.current?.focus();
      }
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, [open]);

  // Follow new output, but stop with its command at the top: a long answer
  // reads from its first line instead of scrolling past it.
  const follow = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const last = [...el.querySelectorAll<HTMLElement>("[data-cmd]")].pop();
    el.scrollTop = Math.min(el.scrollHeight - el.clientHeight, last ? last.offsetTop - 14 : Infinity);
  }, []);
  useEffect(() => follow(), [entries, open, follow]);

  // Keep following stdout while the typewriter mutates text nodes.
  useEffect(() => {
    const el = scrollRef.current;
    if (!open || !el) return;

    let frame = 0;
    const onType = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(follow);
    };
    const observer = new MutationObserver(onType);

    observer.observe(el, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    onType();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [open, follow]);

  const run = (line: string) => {
    skipTyping();
    submit(line);
    setValue("");
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) skipTyping();
    if (e.key === "Enter") {
      submit(value);
      setValue("");
    } else if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const h = history;
      if (!h.length) return;
      histIdxRef.current = Math.min(histIdxRef.current + 1, h.length - 1);
      setValue(h[histIdxRef.current] ?? "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const h = history;
      histIdxRef.current = Math.max(histIdxRef.current - 1, -1);
      setValue(histIdxRef.current === -1 ? "" : h[histIdxRef.current] ?? "");
    } else if (e.key === "ArrowRight" || e.key === "End") {
      // Accept the ghost suggestion when the caret is already at the end —
      // the fish/zsh-autosuggestions gesture.
      const el = e.currentTarget;
      if (ghost && el.selectionStart === value.length && el.selectionEnd === value.length) {
        e.preventDefault();
        setValue(value + ghost);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const cands = complete(value);
      const { cmd } = resolve(value);
      const isCd = cmd?.name === "cd";
      const trailing = /\s$/.test(value);

      if (cands.length === 1 && !trailing) {
        const parts = value.split(/\s+/);
        parts[parts.length - 1] = cands[0];
        setValue(parts.join(" ") + " ");
        // For `cd 01`, echo the full directory name so the completion reads
        // like a real terminal ("01  AI Proctoring Platform"), matching `ls`.
        if (isCd) {
          const p = findProject(cands[0]);
          if (p)
            print([{ kind: "text", text: `${p.num}  ${p.title}`, tone: "signal" }]);
        }
      } else if (cands.length >= 1) {
        // Multiple matches (or browsing after a space): list them. For `cd`,
        // show each project's full title next to its number, like `ls`.
        if (isCd) {
          print([
            {
              kind: "list",
              items: cands.map((c) => {
                const p = findProject(c);
                return p ? { label: p.num, value: p.title } : { label: c };
              }),
            },
          ]);
        } else if (cands.length > 1) {
          print([{ kind: "text", text: cands.join("   "), tone: "muted" }]);
        }
      } else if (ghost) {
        // No completion candidates but a history ghost is showing —
        // Tab accepts it, same as →.
        setValue(value + ghost);
      }
    }
  };

  const dur = reduce ? 0 : undefined;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="term-scrim"
          className="fixed inset-0 z-[95] flex items-start justify-center bg-[var(--void)]/45 backdrop-blur-[6px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: dur ?? 0.18 }}
          onMouseDown={onClose}
          data-cursor="Close"
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Command terminal"
            data-cursor=""
            data-cursor-theme="dark"
            className="term-panel grain relative mt-[8svh] flex max-h-[78svh] w-[92vw] max-w-[740px] flex-col overflow-hidden rounded-[20px] text-[var(--bone)] md:mt-[11vh]"
            style={{ fontFamily: "var(--font-jetbrains), ui-monospace, monospace" }}
            initial={{ opacity: 0, transform: "translateY(10px) scale(0.98)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(6px) scale(0.985)" }}
            transition={{ duration: dur ?? 0.22, ease: [0.23, 1, 0.32, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Title bar */}
            <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4">
              <span className="flex min-w-0 items-center gap-2.5 text-[12.5px]">
                <span aria-hidden className="grid h-6 w-7 shrink-0 place-items-center rounded-md bg-white/[0.07] text-[11px] font-semibold text-[var(--signal)]">
                  &gt;_
                </span>
                <span className="truncate text-[var(--bone-3)]">
                  {PROMPT_HOST}
                  <span className="text-[var(--bone-3)]">:</span>
                  <span className="text-[var(--bone-2)]">{cwdPath(cwd)}</span>
                </span>
              </span>
              <button type="button" onClick={onClose} aria-label="Close terminal" className="term-key">
                esc
              </button>
            </div>

            {/* Scrollback (a click finishes anything still typing) */}
            <div
              ref={scrollRef}
              onMouseDown={skipTyping}
              data-lenis-prevent
              className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 text-[13px] leading-[1.7] md:px-5 md:text-[14px]"
            >
              {entries.map((entry, i) =>
                entry.kind === "input" ? (
                  <p key={i} data-cmd className="mt-5 break-words first:mt-0">
                    <span className="text-[var(--bone-3)]">{entry.path}</span>
                    <span className="text-[var(--signal)]"> ❯ </span>
                    <span className="text-[var(--bone)]">{entry.text}</span>
                  </p>
                ) : (
                  <div key={i} className="mt-1">
                    {(() => {
                      let delayMs = 0;

                      return entry.lines.map((ln, j) => {
                        const lineDelayMs = delayMs;
                        delayMs +=
                          lineWordCount(ln) * TYPE_WORD_MS + TYPE_LINE_PAUSE_MS;

                        return (
                          <ResultLine
                            key={j}
                            line={ln}
                            delayMs={lineDelayMs}
                            reduce={Boolean(reduce) || Boolean(entry.instant)}
                            onInternal={navigate}
                            onExternal={openExternal}
                          />
                        );
                      });
                    })()}
                  </div>
                )
              )}
            </div>

            {/* One-tap starters */}
            <div className="shrink-0 overflow-x-auto border-t border-white/[0.07] px-4 pb-1.5 pt-3 [scrollbar-width:none]">
              <div
                className="liquid-nav liquid-nav--dark relative flex w-max rounded-full p-1"
                onPointerLeave={() => setChip(null)}
                onBlur={() => setChip(null)}
              >
                <LiquidPill target={chip} />
                {QUICK.map((q, i) => (
                  <button
                    key={q}
                    type="button"
                    data-liquid
                    onClick={() => run(q)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setChip(i)}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && setChip(i)}
                    className={cn("term-chip", i === chip && "is-on")}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Input — with fish-style ghost suggestion behind the caret.
                The overlay renders the typed text invisibly (to position the
                ghost) and the suggestion remainder in dim bone. Mono font =
                identical metrics, so ghost aligns exactly after the caret. */}
            <div className="flex min-h-12 shrink-0 items-center gap-2.5 px-4 pb-2 md:px-5">
              <span aria-hidden className="term-type shrink-0">
                <span className="text-[var(--bone-3)]">{cwdPath(cwd)}</span>
                <span className="text-[var(--signal)]"> ❯</span>
              </span>
              <div className="relative w-full">
                {ghost && (
                  <div
                    aria-hidden
                    className="pointer-events-none term-type absolute inset-0 flex items-center overflow-hidden"
                  >
                    <span className="invisible whitespace-pre">{value}</span>
                    <span className="whitespace-pre text-[var(--bone-3)]/80">{ghost}</span>
                  </div>
                )}
                <input
                  ref={inputRef}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={onKeyDown}
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  aria-label="Command input"
                  className="term-input term-type relative w-full bg-transparent text-[var(--bone)] caret-[var(--signal)] placeholder:text-[var(--bone-3)]"
                  placeholder="type a command…"
                />
              </div>
              {ghost && (
                <span aria-hidden className="hidden md:block">
                  <span className="term-key">tab</span>
                </span>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

// ── One line of output ─────────────────────────────────────────────────────
function ResultLine({
  line,
  delayMs,
  reduce,
  onInternal,
  onExternal,
}: {
  line: CommandResultLine;
  delayMs: number;
  reduce: boolean;
  onInternal: (href: string) => void;
  onExternal: (href: string) => void;
}) {
  if (line.kind === "spacer") return <div className="h-2" aria-hidden />;

  if (line.kind === "code")
    return (
      <pre
        className="term-code my-1.5 overflow-x-auto rounded-xl border border-white/[0.06] bg-white/[0.035] px-3.5 py-2.5 text-[12.5px] leading-[1.6]"
        style={reduce ? undefined : { animationDelay: `${delayMs}ms` }}
      >
        <code>{highlightJson(line.text)}</code>
      </pre>
    );

  if (line.kind === "text")
    return (
      <AnimatedText
        text={line.text}
        delayMs={delayMs}
        reduce={reduce}
        className={cn("break-words", toneClass[line.tone ?? "normal"])}
      />
    );

  if (line.kind === "link")
    return (
      <p>
        <LinkBit
          label={line.label}
          href={line.href}
          external={line.external}
          delayMs={delayMs}
          reduce={reduce}
          onInternal={onInternal}
          onExternal={onExternal}
        />
      </p>
    );

  // list: labels share one column when they are short enough to
  const label = Math.max(9, ...line.items.map((it) => it.label.trimEnd().length + (it.external ? 2 : 0)));
  const columns = label <= 16 && line.items.some((it) => it.value);
  return (
    <ul className="my-1 flex flex-col gap-1">
      {line.items.map((it, i) => {
        const currentDelayMs = itemDelayMs(line.items, i, delayMs);

        return (
          <li
            key={i}
            className={cn("items-baseline gap-x-4", columns && label <= 11 ? "grid" : "flex flex-wrap", columns && "md:grid")}
            style={columns ? { gridTemplateColumns: `${label}ch minmax(0, 1fr)` } : undefined}
          >
            {it.href ? (
              <LinkBit
                label={it.label}
                href={it.href}
                external={it.external}
                delayMs={currentDelayMs}
                reduce={reduce}
                onInternal={onInternal}
                onExternal={onExternal}
              />
            ) : (
              <TypedSpan
                text={it.label}
                delayMs={currentDelayMs}
                reduce={reduce}
                className="text-[var(--bone)]"
              />
            )}
            {it.value && (
              <TypedSpan
                text={it.value}
                delayMs={
                  currentDelayMs +
                  wordCount(it.label) * TYPE_WORD_MS +
                  TYPE_LINE_PAUSE_MS / 2
                }
                reduce={reduce}
                className="text-[var(--bone-3)]"
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function AnimatedText({
  text,
  delayMs,
  reduce,
  className,
}: {
  text: string;
  delayMs: number;
  reduce: boolean;
  className?: string;
}) {
  const typed = useTypedText(text, delayMs, !reduce);

  return (
    <p className={className}>
      {typed.text}
      {typed.started && !typed.done && (
        <span className="text-[var(--signal)]">_</span>
      )}
    </p>
  );
}

function TypedSpan({
  text,
  delayMs,
  reduce,
  className,
}: {
  text: string;
  delayMs: number;
  reduce: boolean;
  className?: string;
}) {
  const typed = useTypedText(text, delayMs, !reduce);

  return <span className={className}>{typed.text}</span>;
}

function useTypedText(text: string, delayMs: number, enabled: boolean) {
  const [typed, setTyped] = useState({
    done: !enabled,
    started: !enabled,
    text: enabled ? "" : text,
  });

  useEffect(() => {
    if (!enabled) return;

    const parts = text.match(/\S+\s*/g) ?? [text];
    let index = 0;
    let cancelled = false;
    let intervalId: number | undefined;

    const timeoutId = window.setTimeout(() => {
      if (cancelled) return;
      setTyped({ done: parts.length <= 1, started: true, text: parts[0] ?? "" });
      index = 1;

      intervalId = window.setInterval(() => {
        if (cancelled) {
          window.clearInterval(intervalId);
          return;
        }
        index += 1;
        setTyped({
          done: index >= parts.length,
          started: true,
          text: parts.slice(0, index).join(""),
        });
        if (index >= parts.length) window.clearInterval(intervalId);
      }, TYPE_WORD_MS);
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [delayMs, enabled, text]);

  return enabled ? typed : { done: true, started: true, text };
}

/** Light JSON colouring: keys, strings, numbers, literals. */
function highlightJson(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?)|\b(true|false|null)\b/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] && m[2]) {
      out.push(<span key={k++} className="text-[var(--bone-2)]">{m[1]}</span>, m[2]);
    } else if (m[1]) {
      out.push(<span key={k++} className="text-[#9CC5A1]">{m[1]}</span>);
    } else if (m[3]) {
      out.push(<span key={k++} className="text-[var(--signal)]">{m[3]}</span>);
    } else {
      out.push(<span key={k++} className="text-[var(--bone-3)]">{m[4]}</span>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function wordCount(text: string) {
  return text.match(/\S+/g)?.length ?? 0;
}

function lineWordCount(line: CommandResultLine) {
  if (line.kind === "spacer") return 0;
  if (line.kind === "code") return 6;
  if (line.kind === "text") return wordCount(line.text);
  if (line.kind === "link") return wordCount(line.label);
  return line.items.reduce(
    (total, item) =>
      total + wordCount(item.label) + wordCount(item.value ?? ""),
    0
  );
}

function itemDelayMs(items: { label: string; value?: string }[], index: number, baseDelayMs: number) {
  return items.slice(0, index).reduce(
    (total, item) =>
      total +
      wordCount(item.label) * TYPE_WORD_MS +
      wordCount(item.value ?? "") * TYPE_WORD_MS +
      TYPE_LINE_PAUSE_MS,
    baseDelayMs
  );
}

function LinkBit({
  label,
  href,
  external,
  delayMs,
  reduce,
  onInternal,
  onExternal,
}: {
  label: string;
  href: string;
  external?: boolean;
  delayMs: number;
  reduce: boolean;
  onInternal: (href: string) => void;
  onExternal: (href: string) => void;
}) {
  const isExternal =
    external ||
    href.startsWith("http") ||
    href.startsWith("mailto:") ||
    /\.[a-z0-9]{2,4}$/i.test(href);
  const typedLabel = useTypedText(label, delayMs, !reduce);

  return (
    <button
      type="button"
      onClick={() => (isExternal ? onExternal(href) : onInternal(href))}
      className="text-left text-[var(--signal)] underline decoration-[var(--signal-low)] underline-offset-2 transition-colors hover:text-[var(--signal-hi)]"
    >
      {typedLabel.text}
      {isExternal && typedLabel.done && <span aria-hidden> ↗</span>}
    </button>
  );
}
