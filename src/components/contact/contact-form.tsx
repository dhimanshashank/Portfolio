"use client";

import { useState, type FormEvent } from "react";
import { MeArt } from "@/components/sections/me-art";
import { emitAvatarReaction } from "@/lib/avatar-events";
import { person } from "@/lib/person";
import { cn } from "@/lib/utils";

/**
 * <ContactForm>
 *
 * POSTs to /api/contact, which sends through Resend straight to the inbox.
 * States: idle → sending → success | error (fields kept so the visitor can
 * retry, with a direct-email fallback). Empty or invalid fields are pointed out
 * next to each field before anything is sent. The server validates again.
 */

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "success" }
  | { kind: "error"; message: string };

const initialFields = { name: "", email: "", subject: "", message: "" };

const HIRING = "I'm hiring";
const REASONS = [HIRING, "Freelance work", "A question about your work", "Just saying hi"];

type FieldKey = "name" | "email" | "message";
type FieldErrors = Partial<Record<FieldKey, string>>;

/** Same rules as /api/contact, worded for the person filling it in. */
function check(f: typeof initialFields): FieldErrors {
  const errors: FieldErrors = {};
  const name = f.name.trim();
  const email = f.email.trim();
  const message = f.message.trim();
  if (!name) errors.name = "Add your name.";
  else if (name.length > 120) errors.name = "Keep your name under 120 characters.";
  if (!email) errors.email = "Add your email so I can reply.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Check this address, e.g. you@company.com.";
  if (!message) errors.message = "Write a short message.";
  else if (message.length < 5) errors.message = "Add a little more detail.";
  else if (message.length > 5000) errors.message = "Keep it under 5,000 characters.";
  return errors;
}

export function ContactForm() {
  const [fields, setFields] = useState(initialFields);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<FieldErrors>({});

  const set = (key: keyof typeof fields, value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    if (status.kind === "error") setStatus({ kind: "idle" });
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status.kind === "sending") return;
    const found = check(fields);
    const first = (["name", "email", "message"] as const).find((k) => found[k]);
    setErrors(found);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setStatus({ kind: "error", message: body?.error ?? "Couldn't send right now." });
        return;
      }
      setFields(initialFields);
      setStatus({ kind: "success" });
      emitAvatarReaction({ kind: "sent" });
    } catch {
      setStatus({ kind: "error", message: "Network issue. Check your connection and try again." });
    }
  };

  const sending = status.kind === "sending";

  if (status.kind === "success") {
    return (
      <div role="status" className="relative overflow-hidden rounded-[22px] border border-line bg-card p-7 md:p-10">
        <MeArt pose="thumbs" motion="pop" sizes="200px" className="mb-4 w-[150px] md:absolute md:bottom-0 md:right-6 md:mb-0 md:w-[200px]" />
        <p className="font-mono text-[12px] text-ok">SENT ✓</p>
        <p className="mt-3 font-display text-[30px] font-medium leading-tight tracking-[-0.02em]">
          Thanks, it&apos;s in my inbox.
        </p>
        <p className="mt-2 text-[16px] text-ink-2">I&apos;ll reply to the email you gave.</p>
        <button
          type="button"
          onClick={() => setStatus({ kind: "idle" })}
          className="mt-6 inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4"
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-[22px] border border-line bg-card p-5 md:p-8" noValidate>
      <fieldset className="mb-6">
        <legend className="mb-3 text-[14px] font-medium text-ink-2">What&apos;s it about?</legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => set("subject", fields.subject === r ? "" : r)}
              aria-pressed={fields.subject === r}
              className={cn(
                "min-h-10 rounded-full border px-4 text-[14px] transition-colors",
                fields.subject === r
                  ? "border-ink bg-ink text-paper"
                  : "border-line-strong text-ink-2 hover:border-ink",
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" id="name" error={errors.name}>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            disabled={sending}
            value={fields.name}
            onChange={(e) => set("name", e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputCls}
          />
        </Field>
        <Field label="Your email" id="email" error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            disabled={sending}
            value={fields.email}
            onChange={(e) => set("email", e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputCls}
          />
        </Field>
      </div>
      <div className="mt-5">
        <Field label="Message" id="message" error={errors.message}>
          <textarea
            id="message"
            rows={5}
            required
            disabled={sending}
            value={fields.message}
            onChange={(e) => set("message", e.target.value)}
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? "message-error" : undefined}
            placeholder={
              fields.subject === HIRING
                ? "The role, the team, and a link to the job post if you have one."
                : "What you're building, or the problem you're stuck on. Links are welcome."
            }
            className={cn(inputCls, "min-h-[150px] resize-y py-3")}
          />
        </Field>
      </div>

      {status.kind === "error" && (
        <p role="alert" className="mt-5 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-[14px] text-danger">
          {status.message} Or email{" "}
          <a href={`mailto:${person.email}`} className="font-medium underline">
            {person.email}
          </a>
          .
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-signal-cta px-7 text-[16px] font-medium text-white transition-colors hover:bg-signal-cta-hi disabled:opacity-60 sm:w-auto"
      >
        {sending ? "Sending…" : "Send message"}
        {!sending && <span aria-hidden>→</span>}
      </button>
    </form>
  );
}

const inputCls =
  "block w-full rounded-xl border border-line-strong bg-paper px-4 py-3 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-4 focus:border-ink aria-invalid:border-danger disabled:opacity-60";

function Field({
  label,
  id,
  error,
  children,
}: {
  label: string;
  id: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[14px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
