/**
 * Company-type pages (/for/<area>). Each puts the most relevant proof first
 * for one kind of business. They name the kind of business, never a
 * company, and are kept out of search results: they're for sending with a
 * referral message or application.
 */

import { R, type Receipt } from "./work-data";

export type Lens = {
  area: string;
  label: string;
  title: string;
  intro: string;
  proof: Receipt[];
  /** Project ids, most relevant first. */
  order: string[];
  bring: { title: string; line: string }[];
};

export const lenses: Lens[] = [
  {
    area: "payments",
    label: "Payments and fintech",
    title: "For teams where every request has to be right.",
    intro:
      "Payments and trading need systems that stay correct when things fail halfway. Most of my work is about exactly that: what happens when the network drops, the browser crashes, or the provider goes down.",
    proof: [R.students, R.chatLatency, R.queryLatency],
    order: ["proctoring", "messaging", "ai", "tracklane"],
    bring: [
      { title: "Designing for failure first", line: "Exam recordings that survive a crashed browser; payment webhooks, not the browser, deciding when an order is paid (Eventify)." },
      { title: "Fast reads under load", line: "Caching and batching that cut chat reply time 70% and database round-trips 60%." },
      { title: "Careful with data", line: "Indexes matched to real queries; history that stays fast however far back you go." },
    ],
  },
  {
    area: "devtools",
    label: "Developer tools",
    title: "For teams building tools developers rely on.",
    intro:
      "Developer tools are judged by APIs that behave, clear errors, and things that just work. I build TrackLane, a work record for developers that's live as an early version, and the platform APIs I work on serve several internal teams.",
    proof: [R.aiFeatures, R.chatLatency, R.roundTrips],
    order: ["tracklane", "ai", "messaging", "proctoring"],
    bring: [
      { title: "APIs other teams build on", line: "REST APIs serving 3+ internal services at Masters' Union." },
      { title: "Context that travels", line: "TrackLane's “Copy for Claude Code” copies a round as plain text for an AI tool. Agent access over MCP is planned for v0.5." },
      { title: "Shipping in public", line: "TrackLane's code, build plan and early version are open to everyone." },
    ],
  },
  {
    area: "scale",
    label: "High-traffic consumer apps",
    title: "For teams whose traffic arrives all at once.",
    intro:
      "Consumer apps get their traffic in bursts. My best work came from a system that fell over at five users and now handles 200+ on one server, by moving the work somewhere better rather than buying bigger machines.",
    proof: [R.students, R.throughput, R.alertDelay],
    order: ["proctoring", "messaging", "ai", "tracklane"],
    bring: [
      { title: "Finding where the work really is", line: "Moving video checking into browsers took one server from 5 to 200+ students." },
      { title: "Live features at volume", line: "Chat for a whole platform with delivery under 100ms." },
      { title: "Numbers before opinions", line: "Every claim here has a before, an after, and how it was measured." },
    ],
  },
  {
    area: "ai",
    label: "AI products",
    title: "For teams putting AI in front of real users.",
    intro:
      "Three AI features I shipped run in production daily. I keep provider routing, fallback models, schema checks, and token budgets in one gateway so a flaky upstream model never breaks the UI.",
    proof: [R.aiFeatures, R.students, R.chatLatency],
    order: ["ai", "proctoring", "tracklane", "messaging"],
    bring: [
      { title: "One gateway for every model call", line: "Provider fallbacks, retries, rate limits, and spend caps configured once instead of duplicated across routes." },
      { title: "Edge inference when servers shouldn't pay", line: "MediaPipe gaze and tab checks run inside the student's browser, requiring multiple agreeing signals before flagging." },
      { title: "Work context for AI tools", line: "In TrackLane, one click copies a round as plain text for an AI tool. An MCP server for agents is planned for v0.5." },
    ],
  },
];

export const lensByArea = (area: string) => lenses.find((l) => l.area === area);
