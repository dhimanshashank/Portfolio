"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The "already read" trick, as a toy. Toggle whether Riya has the chat
 * open, send a message, and see what she gets: the message lands as read
 * inside the open chat, or an unread badge appears on her list.
 */
export function RoomsDemo() {
  const [viewing, setViewing] = useState(true);
  const [sent, setSent] = useState(0);
  const [unread, setUnread] = useState(0);
  const [last, setLast] = useState<"read" | "badge" | null>(null);

  const send = () => {
    setSent((n) => n + 1);
    if (viewing) setLast("read");
    else {
      setUnread((n) => n + 1);
      setLast("badge");
    }
  };

  return (
    <div className="mt-6 rounded-[22px] border border-line bg-card p-4 md:p-6">
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr] md:gap-8">
        <div>
          <p className="text-[14px] font-medium text-ink-2">Try it</p>
          <label className="mt-3 flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line bg-paper px-4">
            <span className="text-[15px]">Riya has this chat open</span>
            <input
              type="checkbox"
              checked={viewing}
              onChange={(e) => {
                setViewing(e.target.checked);
                if (e.target.checked) setUnread(0);
                setLast(null);
              }}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="relative h-7 w-12 rounded-full bg-line-strong transition-colors peer-checked:bg-ok peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal-cta after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
            />
          </label>
          <button
            type="button"
            onClick={send}
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium text-paper transition-[background-color,transform] hover:bg-signal-cta active:scale-[0.97]"
          >
            Send Riya a message
          </button>
          <p className="mt-3 min-h-[3em] text-[14px] leading-snug text-ink-3" aria-live="polite">
            {last === "read" && "She's already looking at the chat, so it arrives already read. No badge, no ping."}
            {last === "badge" && "She's elsewhere, so only her personal room hears about it: the unread badge goes up."}
            {!last && "Each person sits in two rooms: their own, and the chat they have open."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3" aria-hidden>
          <Room title="Riya's own room" active={!viewing && last === "badge"}>
            <div className="flex items-center justify-between rounded-lg bg-paper px-3 py-2 text-[13px]">
              <span>Study group</span>
              <span
                key={unread}
                className={cn(
                  "min-w-6 rounded-full px-1.5 text-center font-mono text-[12px] leading-6 transition-colors",
                  unread > 0 && "motion-safe:animate-[pop_0.45s_cubic-bezier(0.34,1.56,0.64,1)_both]",
                  unread ? "bg-signal-cta text-white" : "bg-line text-ink-4",
                )}
              >
                {unread}
              </span>
            </div>
            <p className="mt-2 text-[12px] leading-snug text-ink-4">Badges, unread counts, the chat list</p>
          </Room>
          <Room title="The open chat" active={viewing && last === "read"} dim={!viewing}>
            <div className="flex flex-col gap-1.5">
              {Array.from({ length: Math.min(sent, 3) }, (_, n) => (
                <span
                  key={`${sent}-${n}`}
                  className="self-end rounded-xl rounded-br-sm bg-ink px-2.5 py-1 text-[12px] text-paper origin-bottom-right motion-safe:animate-[bubble-in_0.35s_cubic-bezier(0.16,1,0.3,1)_both]"
                >
                  Hi Riya {viewing ? "✓✓" : "✓"}
                </span>
              ))}
              {sent === 0 && <span className="text-[12px] text-ink-4">No messages yet</span>}
            </div>
            <p className="mt-2 text-[12px] leading-snug text-ink-4">{viewing ? "Riya is here" : "Riya isn't here"}</p>
          </Room>
        </div>
      </div>
    </div>
  );
}

function Room({
  title,
  active,
  dim,
  children,
}: {
  title: string;
  active?: boolean;
  dim?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-3 transition-[border-color,opacity] duration-300",
        active ? "border-signal-cta" : "border-line",
        dim && "opacity-55",
      )}
    >
      <p className="mb-2 text-[12.5px] font-medium text-ink-2">{title}</p>
      {children}
    </div>
  );
}
