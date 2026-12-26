/**
 * Terminal command registry — the portfolio as a REPL.
 *
 * Data-driven: everything a command prints is sourced from person.ts and
 * work-data.ts, never hardcoded prose. Adding a command = one object here.
 * Kept honest (a real REPL, not a fake dashboard) per CONTEXT.md.
 */

import { person } from "@/lib/person";
import { projects as siteProjects, tracklaneRoadmap, projectById, type ProjectStatus } from "@/lib/work-data";
import { career, currentRole } from "@/lib/experience-data";
import { SKILL_GROUPS } from "@/lib/skills";
import { articles, incidents } from "@/lib/writing";

/** The terminal's view of a project (numbered like directories). */
export type WorkProject = {
  id: string;
  slug: string;
  num: string;
  title: string;
  tagline: string;
  blurb: string;
  stack: string[];
  metrics: { value: string; label: string }[];
  context?: string;
  caseStudy: boolean;
  liveUrl?: string;
};

const projects: WorkProject[] = siteProjects.map((p, i) => ({
  id: p.id,
  slug: p.slug,
  num: String(i + 1).padStart(2, "0"),
  title: p.title,
  tagline: p.oneLiner,
  blurb: p.summary,
  stack: p.stack,
  metrics: p.proof.map((r) => ({ value: r.value, label: r.label })),
  context: p.org,
  caseStudy: true,
  liveUrl: p.live,
}));

export type Tone = "normal" | "muted" | "signal" | "success" | "error";

export type ListItem = {
  label: string;
  value?: string;
  href?: string;
  external?: boolean;
};

export type CommandResultLine =
  | { kind: "text"; text: string; tone?: Tone }
  | { kind: "link"; label: string; href: string; external?: boolean }
  | { kind: "list"; items: ListItem[] }
  /** Preformatted block (JSON from `curl`). Shown at once, never typed out. */
  | { kind: "code"; text: string }
  | { kind: "spacer" };

export type CommandContext = {
  args: string[];
  raw: string;
  navigate: (href: string) => void; // client-side internal nav
  openExternal: (href: string) => void; // new tab / mailto
  clear: () => void;
  print: (lines: CommandResultLine[]) => void;
  registry: Command[];
  /** Current working "directory": a project id, or null at ~ (root). */
  cwd: string | null;
  setCwd: (id: string | null) => void;
};

/** Help sections — rendered in this order by `help`. */
export type CommandGroup = "navigate" | "explore" | "connect" | "system";

export type Command = {
  name: string;
  aliases?: string[];
  summary: string;
  usage?: string;
  /** Which `help` section this belongs to. Hidden commands don't need one. */
  group?: CommandGroup;
  hidden?: boolean; // easter eggs / shorthands not listed by `help`
  complete?: (ctx: { args: string[] }) => string[];
  run: (ctx: CommandContext) => void | Promise<void>;
};

// Friendly section names → routes.
const ROUTES: Record<string, string> = {
  home: "/",
  work: "/work",
  about: "/about",
  log: "/writing",
  writing: "/writing",
  notes: "/writing",
  blog: "/writing",
  ai: "/work/ai-features",
  "ai-features": "/work/ai-features",
  tracklane: "/work/tracklane",
  chat: "/work/messaging-system",
  contact: "/contact",
  proctoring: "/work/proctoring-system",
  "proctoring-system": "/work/proctoring-system",
  messaging: "/work/messaging-system",
  "messaging-system": "/work/messaging-system",
};

const CAT_FILES = ["about", "resume", "work", "contact"];

/* ─── Fake API for `curl` — every value comes from the site's own data ─── */

const countOf = (s: ProjectStatus) => siteProjects.filter((p) => p.status === s).length;
const STATUS_WORD: Record<ProjectStatus, string> = {
  "In production": "live",
  "Live, early version": "live, early version",
  "In development": "building",
};
const STATUS_LABEL: Record<ProjectStatus, string> = {
  "In production": "● live      ",
  "Live, early version": "● live early",
  "In development": "◐ building  ",
};
const tracklane = projectById("tracklane")!;
const nowBuilding = tracklaneRoadmap.find((v) => v.status === "building");

const API: Record<string, () => unknown> = {
  "/api/me": () => ({
    name: person.name,
    role: person.role,
    title: person.title,
    company: person.company,
    since: currentRole.since,
    location: person.location,
    focus: ["backend systems", "AI features"],
    links: {
      github: person.github.url,
      linkedin: person.linkedin.url,
      resume: `https://shashankdhiman.in${person.resumeUrl}`,
    },
  }),
  "/api/work": () =>
    siteProjects.map((p) => ({
      id: p.id,
      title: p.title,
      status: STATUS_WORD[p.status],
      result: p.proof[0] ? `${p.proof[0].value} ${p.proof[0].label}` : undefined,
      read: `/work/${p.slug}`,
    })),
  "/api/status": () => ({
    project: tracklane.title,
    status: STATUS_WORD[tracklane.status],
    app: tracklane.live,
    release: tracklane.nextRelease,
    building: nowBuilding ? `${nowBuilding.v} · ${nowBuilding.name}` : null,
    shipped: tracklaneRoadmap.filter((v) => v.status === "shipped").map((v) => v.v),
    planned: tracklaneRoadmap.filter((v) => v.status === "next").map((v) => `${v.v} · ${v.name}`),
  }),
};
const ENDPOINTS = Object.keys(API);

const t = (text: string, tone?: Tone): CommandResultLine => ({
  kind: "text",
  text,
  tone,
});

/** Resolve a `cd` argument (num, id, or slug) to a project. */
export function findProject(arg: string): WorkProject | undefined {
  const a = arg.toLowerCase();
  return projects.find((p) => p.num === a || p.id === a || p.slug === a);
}

/** Path shown in the prompt for a given cwd (project id or null). */
export function cwdPath(cwd: string | null): string {
  if (!cwd) return "~";
  const p = projects.find((x) => x.id === cwd);
  return p ? `~/work/${p.num}` : "~";
}

/** A short, Linux-flavoured "readme" for one project dir. */
function projectReadme(p: WorkProject): CommandResultLine[] {
  const lines: CommandResultLine[] = [
    t(`${p.num} · ${p.title}`, "signal"),
    t(`${p.tagline}`, "muted"),
    { kind: "spacer" },
    t(p.blurb),
    { kind: "spacer" },
    t(`stack     ${p.stack.join(" · ")}`, "muted"),
    t(
      `metrics   ${p.metrics
        .map((m) => `${m.value} ${m.label}`)
        .join("   ·   ")}`,
      "muted"
    ),
  ];
  if (p.context) lines.push(t(`shipped   ${p.context}`, "muted"));
  lines.push({ kind: "spacer" });

  const actions: ListItem[] = [];
  if (p.caseStudy) {
    actions.push({
      label: `open ${p.id}`,
      value: "read the case study",
      href: `/work/${p.slug}`,
    });
  } else {
    actions.push({
      label: "open work",
      value: "deep-dive coming soon",
      href: "/work",
    });
  }
  if (p.liveUrl) {
    actions.push({
      label: "demo",
      value: "live deploy",
      href: p.liveUrl,
      external: true,
    });
  }
  lines.push({ kind: "list", items: actions });
  return lines;
}

/** `help` lists the backend-flavoured commands first. */
const HELP_ORDER = ["curl", "career", "stack", "status", "incidents", "whoami", "uptime", "cat", "demo"];
const rank = (name: string) => {
  const i = HELP_ORDER.indexOf(name);
  return i === -1 ? HELP_ORDER.length : i;
};

export const commands: Command[] = [
  {
    name: "help",
    aliases: ["?", "commands"],
    summary: "this screen",
    group: "system",
    run: ({ print, registry }) => {
      const sections: { key: CommandGroup; label: string }[] = [
        { key: "navigate", label: "navigate" },
        { key: "explore", label: "explore" },
        { key: "connect", label: "connect" },
        { key: "system", label: "system" },
      ];

      const lines: CommandResultLine[] = [];
      for (const s of sections) {
        const cmds = registry
          .filter((c) => !c.hidden && c.group === s.key)
          .sort((x, y) => rank(x.name) - rank(y.name));
        if (!cmds.length) continue;
        lines.push(t(s.label, "signal"));
        lines.push({
          kind: "list",
          items: cmds.map((c) => ({ label: c.name, value: c.summary })),
        });
        lines.push({ kind: "spacer" });
      }

      lines.push(
        t("keys   tab completes · ↑ ↓ history · esc closes", "muted"),
        t("try    curl /api/me · career · cd 01", "muted")
      );
      print(lines);
    },
  },
  {
    name: "whoami",
    aliases: ["me"],
    summary: "who is this",
    group: "explore",
    run: ({ print }) =>
      print([
        t(person.name, "signal"),
        t(`${person.title} · at ${person.company} since ${currentRole.since}`),
        t(person.headline, "muted"),
        t(`${person.location} · ${person.locationDetail}`, "muted"),
      ]),
  },
  {
    name: "about",
    summary: "read the story",
    group: "navigate",
    run: ({ navigate }) => navigate("/about"),
  },
  {
    name: "writing",
    aliases: ["blog", "log"],
    summary: "long write-ups and incident notes",
    group: "navigate",
    run: ({ navigate }) => navigate("/writing"),
  },
  {
    name: "work",
    aliases: ["ls", "projects"],
    summary: "list selected work",
    usage: "ls [work]",
    group: "navigate",
    complete: ({ args }) => ["work"].filter((x) => x.startsWith(args[0] ?? "")),
    run: ({ print }) =>
      print([
        {
          kind: "list",
          items: projects.map((p) => ({
            label: `${p.num}  ${p.title}`,
            value: p.tagline,
            href: p.caseStudy ? `/work/${p.slug}` : "/work",
          })),
        },
        { kind: "spacer" },
        t("peek →  cd 01     ·     open →  open proctoring", "muted"),
      ]),
  },
  {
    name: "cd",
    summary: "enter a project dir — cd 01",
    usage: "cd <01|02|03|04|proctoring|messaging|…>",
    group: "navigate",
    complete: ({ args }) => {
      const frag = (args[0] ?? "").toLowerCase();
      // Directory "names" are the project numbers (01, 02, …) plus `..` to go
      // home — one token each so tab-completion stays clean and idempotent.
      // ids/slugs still resolve when run; they're just not offered as tokens.
      return [...projects.map((p) => p.num), ".."].filter((c) =>
        c.startsWith(frag)
      );
    },
    run: ({ args, print, setCwd }) => {
      const arg = (args[0] ?? "").toLowerCase();

      // Any "go home" form → root, list the project dirs.
      if (!arg || arg === "~" || arg === "/" || arg === ".." || arg === "work") {
        setCwd(null);
        return print([
          t("~/work", "muted"),
          {
            kind: "list",
            items: projects.map((p) => ({
              label: `${p.num}  ${p.title}`,
              value: p.tagline,
            })),
          },
          { kind: "spacer" },
          t("enter one →  cd 01", "muted"),
        ]);
      }

      const p = findProject(arg);
      if (!p) {
        return print([
          t(`cd: no such file or directory: ${arg}`, "error"),
        ]);
      }
      setCwd(p.id);
      print(projectReadme(p));
    },
  },
  {
    name: "pwd",
    summary: "print working directory",
    hidden: true,
    run: ({ print, cwd }) => print([t(cwdPath(cwd), "muted")]),
  },
  {
    name: "open",
    aliases: ["goto"],
    summary: "navigate to a section",
    usage: "open <home|work|about|log|contact|proctoring|messaging>",
    group: "navigate",
    complete: ({ args }) =>
      Object.keys(ROUTES).filter((k) => k.startsWith((args[0] ?? "").toLowerCase())),
    run: ({ args, navigate, print, cwd }) => {
      const arg = args[0] ?? "";
      // Bare `open` inside a project dir → open that project.
      if (!arg && cwd) {
        const p = projects.find((x) => x.id === cwd);
        if (p) return navigate(p.caseStudy ? `/work/${p.slug}` : "/work");
      }
      if (arg.startsWith("/")) return navigate(arg);
      const route = ROUTES[arg.toLowerCase()];
      if (!route)
        return print([
          t(`no such section: ${arg || "(none)"} — try 'help'`, "error"),
        ]);
      navigate(route);
    },
  },
  {
    name: "cat",
    summary: "read a pseudo-file",
    usage: "cat <about|resume|work|contact>",
    group: "explore",
    complete: ({ args }) => CAT_FILES.filter((x) => x.startsWith(args[0] ?? "")),
    run: ({ args, navigate, print }) => {
      const file = (args[0] ?? "").toLowerCase();

      if (!file) {
        return print([
          t("cat reads small portfolio files inside this terminal.", "muted"),
          t("available files:", "muted"),
          {
            kind: "list",
            items: CAT_FILES.map((name) => ({
              label: name,
              value: `cat ${name}`,
            })),
          },
        ]);
      }

      if (file === "about") {
        return print([
          t(person.name, "signal"),
          t(person.headline),
          t(`${person.location} · ${person.locationDetail}`, "muted"),
        ]);
      }

      if (file === "work") {
        return print([
          t("selected work", "signal"),
          {
            kind: "list",
            items: projects.map((p) => ({
              label: p.title,
              value: p.tagline,
              href: p.caseStudy ? `/work/${p.slug}` : "/work",
            })),
          },
        ]);
      }

      if (file === "contact") {
        return print([
          t("contact", "signal"),
          { kind: "link", label: person.email, href: `mailto:${person.email}`, external: true },
          { kind: "link", label: "open /contact", href: "/contact" },
        ]);
      }

      if (file === "resume") {
        // The resume has its own viewer page (with a download button).
        return navigate(person.resumeUrl);
      }

      print([t(`cat: ${file}: no such file`, "error")]);
    },
  },
  {
    name: "contact",
    summary: "get in touch",
    group: "connect",
    run: ({ print }) =>
      print([
        { kind: "link", label: person.email, href: `mailto:${person.email}`, external: true },
        { kind: "link", label: "open /contact", href: "/contact" },
      ]),
  },
  {
    name: "social",
    aliases: ["links"],
    summary: "find me elsewhere",
    group: "connect",
    run: ({ print }) =>
      print([
        {
          kind: "list",
          items: [
            { label: "github", value: person.github.handle, href: person.github.url, external: true },
            { label: "linkedin", value: "shashankdhiman-in", href: person.linkedin.url, external: true },
            { label: "leetcode", value: person.leetcode.handle, href: person.leetcode.url, external: true },
          ],
        },
      ]),
  },
  { name: "gh", summary: "open GitHub", hidden: true, run: ({ openExternal }) => openExternal(person.github.url) },
  { name: "li", summary: "open LinkedIn", hidden: true, run: ({ openExternal }) => openExternal(person.linkedin.url) },
  { name: "lc", summary: "open LeetCode", hidden: true, run: ({ openExternal }) => openExternal(person.leetcode.url) },
  {
    name: "demo",
    summary: "open the live proctoring demo",
    group: "explore",
    run: ({ openExternal, print }) => {
      const p = projects.find((x) => x.id === "proctoring");
      if (p?.liveUrl) return openExternal(p.liveUrl);
      print([t("no live demo configured", "error")]);
    },
  },
  {
    name: "uptime",
    summary: "what's running right now",
    group: "explore",
    run: ({ print }) =>
      print([
        t(
          [
            `${countOf("In production")} systems in use`,
            countOf("Live, early version") && `${countOf("Live, early version")} live as an early version`,
            countOf("In development") && `${countOf("In development")} being built`,
          ]
            .filter(Boolean)
            .join(" · ")
        ),
        t(`at ${currentRole.org} since ${currentRole.since}`, "muted"),
        {
          kind: "list",
          items: siteProjects.map((p) => ({
            label: STATUS_LABEL[p.status],
            value: p.title,
          })),
        },
      ]),
  },
  {
    name: "curl",
    summary: "ask the portfolio API — curl /api/me",
    usage: "curl </api/me|/api/work|/api/status>",
    group: "explore",
    complete: ({ args }) => ENDPOINTS.filter((e) => e.startsWith(args[0] ?? "")),
    run: ({ args, print }) => {
      const raw = args.find((a) => !a.startsWith("-")) ?? "";
      const path = raw.replace(/^https?:\/\/[^/]+/, "") || "";
      if (!path) {
        return print([
          t("usage: curl /api/me", "muted"),
          { kind: "list", items: ENDPOINTS.map((e) => ({ label: e })) },
        ]);
      }
      const handler = API[path];
      if (!handler) {
        return print([
          t(`HTTP/1.1 404 Not Found  ${path}`, "error"),
          t(`try: ${ENDPOINTS.join(" · ")}`, "muted"),
        ]);
      }
      print([
        t("HTTP/1.1 200 OK · application/json", "success"),
        { kind: "code", text: JSON.stringify(handler(), null, 2) },
      ]);
    },
  },
  {
    name: "career",
    aliases: ["experience", "history"],
    summary: "where I've worked and studied",
    group: "explore",
    run: ({ print }) =>
      print([
        {
          kind: "list",
          items: [...career].reverse().map((c) => ({
            label: c.date.padEnd(14, " "),
            value: `${c.title} · ${c.org}`,
          })),
        },
        { kind: "spacer" },
        { kind: "link", label: "the full story → /about", href: "/about" },
      ]),
  },
  {
    name: "stack",
    aliases: ["skills", "tools"],
    summary: "the tools I use, by area",
    group: "explore",
    run: ({ print }) =>
      print([
        {
          kind: "list",
          items: SKILL_GROUPS.map((g) => ({
            label: g.label.toLowerCase().padEnd(13, " "),
            value: g.items.join(" · "),
          })),
        },
      ]),
  },
  {
    name: "status",
    aliases: ["tracklane", "building"],
    summary: "what's live in TrackLane, and what's planned",
    group: "explore",
    run: ({ print }) =>
      print([
        t("TrackLane, live as an early version, built in public", "signal"),
        {
          kind: "list",
          items: tracklaneRoadmap.map((v) => ({
            label: `${v.status === "shipped" ? "✓" : v.status === "building" ? "◐" : "○"} ${v.v.padEnd(5, " ")}`,
            value: v.status === "building" ? `${v.name}  ← now` : v.status === "next" ? `${v.name} (planned)` : v.name,
          })),
        },
        { kind: "spacer" },
        { kind: "link", label: "open the app", href: tracklane.live!, external: true },
        { kind: "link", label: "open /work/tracklane", href: "/work/tracklane" },
      ]),
  },
  {
    name: "incidents",
    aliases: ["broke", "postmortems"],
    summary: "things that broke, and the fix",
    group: "explore",
    run: ({ print }) =>
      print([
        {
          kind: "list",
          items: [
            ...incidents.map((n) => ({ label: n.date.padEnd(9, " "), value: n.title })),
            ...articles.map((a) => ({ label: a.date.padEnd(9, " "), value: a.title })),
          ],
        },
        { kind: "spacer" },
        { kind: "link", label: "read them → /writing", href: "/writing" },
      ]),
  },
  {
    name: "clear",
    aliases: ["cls"],
    summary: "clear the screen",
    group: "system",
    run: ({ clear }) => clear(),
  },
  {
    name: "sudo",
    summary: "elevated",
    hidden: true,
    run: ({ args, print }) => {
      const what = args.join(" ").toLowerCase();
      if (what.startsWith("rm")) {
        return print([
          t("sudo: nice try. this site has backups.", "error"),
        ]);
      }
      print([
        t("sudo: permission denied. this terminal only reads.", "error"),
        t("want to say hello instead? → contact", "muted"),
      ]);
    },
  },
];

/** Split input into a matched command + trailing args. */
export function resolve(input: string): { cmd?: Command; args: string[] } {
  const parts = input.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { args: [] };
  const head = parts[0].toLowerCase();
  const cmd = commands.find(
    (c) => c.name === head || c.aliases?.includes(head)
  );
  return { cmd, args: parts.slice(1) };
}

/** Tab-completion candidates for the current input. */
export function complete(input: string): string[] {
  const hasSpace = /\s/.test(input.trimStart());
  const parts = input.trim().split(/\s+/).filter(Boolean);
  if (!hasSpace) {
    const frag = (parts[0] ?? "").toLowerCase();
    return commands
      .filter((c) => !c.hidden && c.name.startsWith(frag))
      .map((c) => c.name);
  }
  const { cmd, args } = resolve(input);
  if (!cmd?.complete) return [];
  return cmd.complete({ args });
}

/**
 * Fish-style inline suggestion: the full line the ghost text proposes.
 * Priority: (1) most recent history line extending the input — repeating
 * yourself is the common case in a real shell — then (2) the first
 * completion candidate for the token being typed. Returns null when there
 * is nothing to suggest. Tab stays the explicit chooser; the ghost is a hint.
 */
export function suggest(input: string, history: string[]): string | null {
  if (!input.trim()) return null;

  const fromHistory = history.find((h) => h.startsWith(input) && h !== input);
  if (fromHistory) return fromHistory;

  const parts = input.split(/\s+/);
  const last = (parts[parts.length - 1] ?? "").toLowerCase();
  const cand = complete(input).find((c) => c.startsWith(last) && c !== last);
  if (!cand) return null;

  parts[parts.length - 1] = cand;
  const line = parts.join(" ");
  return line === input ? null : line;
}
