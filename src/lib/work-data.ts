/**
 * Work — every project and every number on the site.
 *
 * The rule: every figure is a Receipt. A receipt says what changed, what
 * did it, and where the proof is told. Use only numbers from the resume or
 * the published case studies; when the proof isn't online yet, say so in
 * `pending` instead of inventing a method.
 */

import { person } from "./person";
import { artUrl } from "./assets";

export type Receipt = {
  /** The figure as displayed: "200+", "−70%". */
  value: string;
  /** Plain-words label under the figure. */
  label: string;
  /** Optional before/after (or breakdown) lines printed on the slip. */
  rows?: [string, string][];
  /** One or two sentences: what made the change. */
  how: string;
  /** Where the full story or proof lives. */
  source?: { label: string; href?: string };
  /** Honest note when the proof isn't published yet. */
  pending?: string;
};

export type ProjectStatus = "In production" | "Live, early version" | "In development";

/** Open to use today, whether finished or early. */
export const isLive = (s: ProjectStatus) => s !== "In development";
/** Still changing from week to week. An early version is both live and being built. */
export const isBeingBuilt = (s: ProjectStatus) => s !== "In production";

export type Project = {
  id: string;
  slug: string;
  title: string;
  /** One word for tight places, like the phone switch. */
  short: string;
  /** Longer heading for the case study page. Cards and menus keep `title`. */
  caseTitle?: string;
  /** What it does for people, in plain words. Shown first everywhere. */
  oneLiner: string;
  /** Short paragraph, still plain. */
  summary: string;
  org: string;
  period: string;
  status: ProjectStatus;
  proof: Receipt[];
  /** Tech names, shown small, after the plain words. */
  stack: string[];
  live?: string;
  /** Link text for `live` and `repo`, when "Live demo" / "Demo code" don't fit. */
  liveLabel?: string;
  repo?: string;
  repoLabel?: string;
  /** What I did on it. Defaults to "Design to production". */
  myPart?: string;
  /** The next planned release, for products still being built. */
  nextRelease?: string;
  diagram?: { src: string; alt: string; width: number; height: number };
  /**
   * Optional card illustration (2:1, e.g. /art/work-proctoring.webp in
   * public/). When set it replaces the line-drawn motif on the work card.
   * Prompts for generating these: docs/asset-prompts.md.
   */
  art?: string;
  /** Wide header illustration for the case study page (2.2:1). */
  caseArt?: string;
};

/* ─── Shared receipts ─────────────────────────────────────────────────── */

export const R = {
  students: {
    value: "200+",
    label: "students in one live exam",
    rows: [
      ["before", "5 students, server at 100%"],
      ["after", "200+ students, server steady"],
    ],
    how: "Video analysis moved out of the server and into each student's browser. The server now forwards video without decoding it.",
    source: { label: "Proctoring case study", href: "/work/proctoring-system#results" },
  },
  throughput: {
    value: "+35%",
    label: "more exam sessions handled",
    how: "Video intake made asynchronous, so the server no longer waits on each stream before taking the next.",
    source: { label: "Resume, Masters' Union", href: person.resumeUrl },
  },
  alertDelay: {
    value: "110ms",
    label: "from a flag to the admin's screen",
    rows: [
      ["before", "820ms"],
      ["after", "110ms"],
      ["screen redraws per update", "200 → 1"],
    ],
    how: "Live scores moved outside React's state, so only the one student's tile redraws when their score changes.",
    source: { label: "Proctoring case study", href: "/work/proctoring-system#results" },
  },
  queryLatency: {
    value: "−50%",
    label: "faster exam event lookups",
    how: "PostgreSQL indexes matched to how reviewers actually search session events.",
    source: { label: "Resume, Masters' Union", href: person.resumeUrl },
  },
  saved: {
    value: "≈ ₹1 lakh",
    label: "saved per 100 exam sessions",
    how: "Proctoring built in-house instead of paying a third-party service for every session.",
    source: { label: "Execution Expert award", href: "/about#award" },
  },
  aiFeatures: {
    value: "3",
    label: "AI features in production",
    rows: [
      ["1", "exam summaries for reviewers"],
      ["2", "session-notes assistant"],
      ["3", "create work by chatting"],
    ],
    how: "Built through OpenRouter with automatic model fallback, per-feature token caps, and request retries.",
    source: { label: "AI features", href: "/work/ai-features" },
  },
  chatLatency: {
    value: "−70%",
    label: "chat server reply time",
    rows: [
      ["server reply time", "−70%"],
      ["database load", "about −40%"],
    ],
    how: "Redis caching in front of the hot paths: who is online, unread counts and the conversation list.",
    source: { label: "Chat case study", href: "/work/messaging-system#presence" },
  },
  roundTrips: {
    value: "−60%",
    label: "database round-trips for chat history",
    how: "DataLoader batching turned twenty small queries per screen into one per kind of data.",
    source: { label: "Chat case study", href: "/work/messaging-system#history" },
  },
  delivery: {
    value: "<100ms",
    label: "message delivery",
    how: "One delivery path for every chat type: personal rooms for badges, conversation rooms for live messages.",
    source: { label: "Chat case study", href: "/work/messaging-system#delivery" },
  },
  promotion: {
    value: "21 mo",
    label: "to promotion",
    rows: [
      ["joined", "Jan 2025, Associate Software Developer"],
      ["promoted", "Oct 2026, Executive Software Developer"],
    ],
    how: "Promoted at Masters' Union after owning the proctoring platform from design to production.",
    source: { label: "Resume", href: person.resumeUrl },
  },
  analyticsQuery: {
    value: "−55%",
    label: "analytics query time",
    how: "ClickHouse tables partitioned by month and sorted by the columns dashboards filter on.",
    pending: "Short write-up planned.",
  },
  tracklaneTests: {
    value: "766",
    label: "automated tests",
    rows: [
      ["API tests", "375"],
      ["web tests", "391"],
    ],
    how: "The API route tests run against a real PostgreSQL, not a mock.",
    source: { label: "Source code", href: "https://github.com/dhimanshashank/TrackLane" },
  },
} satisfies Record<string, Receipt>;

/* ─── Main projects ───────────────────────────────────────────────────── */

export const projects: Project[] = [
  {
    id: "proctoring",
    art: artUrl("/art/work-proctoring.webp"),
    caseArt: artUrl("/art/case-proctoring.webp"),
    slug: "proctoring-system",
    title: "Online exam proctoring",
    short: "Exams",
    oneLiner:
      "Live exams where a webcam watches each student. I rebuilt it so one server handles 200+ students instead of failing at 5.",
    summary:
      "I owned the platform from design to production. Detection runs in each student's browser, the server only forwards video, and AI writes a summary of every session for reviewers.",
    org: "Masters' Union",
    period: "2025 – now",
    status: "In production",
    proof: [R.students, R.alertDelay, R.throughput],
    stack: ["Node.js", "WebRTC (Mediasoup)", "MediaPipe", "PostgreSQL", "Redis", "DynamoDB", "S3", "n8n", "OpenRouter"],
    live: "https://proctoring.shashankdhiman.in",
    repo: "https://github.com/dhimanshashank/Portfolio/tree/main/apps/proctoring",
    diagram: {
      src: "/work/proctoring/architecture-1.webp",
      alt: "Proctoring system architecture in production",
      width: 1536,
      height: 1024,
    },
  },
  {
    id: "ai",
    art: artUrl("/art/work-ai.webp"),
    caseArt: artUrl("/art/case-ai.webp"),
    slug: "ai-features",
    title: "AI features",
    short: "AI",
    caseTitle: "Three AI features, one gateway",
    oneLiner:
      "Three AI features students and staff use every day: exam summaries, a notes assistant that remembers context, and creating work by chatting.",
    summary:
      "All three run through a single OpenRouter layer that handles model fallbacks, retries, schema checks, and spend caps.",
    org: "Masters' Union",
    period: "2025 – now",
    status: "In production",
    proof: [R.aiFeatures],
    stack: ["OpenRouter", "Node.js", "PostgreSQL", "Prompt design", "Multi-turn context"],
  },
  {
    id: "messaging",
    art: artUrl("/art/work-messaging.webp"),
    caseArt: artUrl("/art/case-messaging.webp"),
    slug: "messaging-system",
    title: "Chat for a learning platform",
    short: "Chat",
    oneLiner:
      "One chat system for private questions, study groups, class discussions and announcements. Replies come back 70% faster.",
    summary:
      "Four kinds of conversation share one delivery path, so read receipts, mentions and attachments were written once and work everywhere.",
    org: "Masters' Union",
    period: "2025 – now",
    status: "In production",
    proof: [R.chatLatency, R.roundTrips, R.delivery],
    stack: ["Node.js", "Socket.IO", "Redis", "PostgreSQL", "DataLoader"],
    diagram: {
      src: "/work/chat/chatSystemArchitecture.webp",
      alt: "Chat system architecture in production",
      width: 2528,
      height: 1684,
    },
  },
  {
    id: "tracklane",
    art: artUrl("/art/work-tracklane.webp"),
    caseArt: artUrl("/art/case-tracklane.webp"),
    slug: "tracklane",
    title: "TrackLane",
    short: "TrackLane",
    oneLiner:
      "A work record for developers. When finished work comes back, you start a new round with its own stages, branch and log, and the earlier rounds stay readable.",
    summary:
      "My own product, live as an early version and open to everyone. The v0.1 release is planned for 10 January 2027. ClickUp and GitLab sync, live updates, and agents reading and writing over MCP are planned for later versions.",
    org: "Independent product",
    period: "2026 – now",
    status: "Live, early version",
    myPart: "Everything",
    nextRelease: "v0.1, planned for 10 January 2027",
    proof: [R.tracklaneTests],
    stack: ["TypeScript", "Node.js", "Fastify", "PostgreSQL", "Redis", "React", "TanStack Query", "Docker"],
    live: "https://tracklane.shashankdhiman.in",
    liveLabel: "Open TrackLane",
    repo: "https://github.com/dhimanshashank/TrackLane",
    repoLabel: "Source code",
  },
];

/* ─── Smaller pieces of work ──────────────────────────────────────────── */

export type MoreWork = {
  id: string;
  title: string;
  line: string;
  org: string;
  year: string;
  proof?: Receipt;
  stack: string[];
  live?: string;
};

export const moreWork: MoreWork[] = [
  {
    id: "analytics",
    title: "Event analytics pipeline",
    line: "Every click in the learning platform flows into ClickHouse through AWS Lambda and is sorted into categories without a redeploy.",
    org: "Masters' Union",
    year: "2025",
    proof: R.analyticsQuery,
    stack: ["AWS Lambda", "SQS", "ClickHouse", "Node.js"],
  },
  {
    id: "resubmit",
    title: "Ask to Resubmit",
    line: "Took over a long-stalled module that lets teachers send work back to students, untangled its state logic and shipped it.",
    org: "Masters' Union",
    year: "2026",
    stack: ["Node.js", "PostgreSQL", "React"],
  },
  {
    id: "eventify",
    title: "Eventify",
    line: "Book and pay for events. The payment webhook, not the browser, decides when an order is paid, so a closed tab never loses a payment.",
    org: "Qspider internship",
    year: "2024",
    stack: ["React", "Node.js", "MongoDB", "Stripe", "JWT"],
    live: "https://eventify.shashankdhiman.in/",
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
export const projectById = (id: string) => projects.find((p) => p.id === id);

/* ─── Tracklane roadmap — update `status` as versions ship ─────────────── */

export type Version = {
  v: string;
  name: string;
  teaches: string;
  status: "shipped" | "building" | "next";
};

/** The same status in words a reader understands: "next" reads as "planned". */
export const versionStatus = (v: Version) => (v.status === "next" ? "planned" : v.status);

export const tracklaneRoadmap: Version[] = [
  { v: "v0.1", name: "Records and sign-in", teaches: "Server-side sessions in an httpOnly cookie, Argon2id passwords, workspaces, cursor pagination", status: "building" },
  { v: "v0.2", name: "History and search", teaches: "Append-only event log, row-level security, full-text search, query plans before and after", status: "next" },
  { v: "v0.3", name: "Background work, ClickUp and GitLab sync", teaches: "Postgres job queue with an outbox, retries, webhooks", status: "next" },
  { v: "v0.4", name: "Live updates", teaches: "WebSockets with resume and backpressure, catching up after being offline", status: "next" },
  { v: "v0.5", name: "Agents can read and write", teaches: "An MCP server with scoped tokens and guardrails, retrieval with an accuracy score", status: "next" },
  { v: "v1.0", name: "Summaries and hardening", teaches: "Structured output, evaluating generated text, cost and latency budgets", status: "next" },
];
