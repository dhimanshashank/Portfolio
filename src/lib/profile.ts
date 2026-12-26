/**
 * The portfolio as plain data, for machines: the JSON Resume at
 * /resume.json, the long summary at /llms-full.txt and structured data.
 * Built from the same files the pages render from, so it never drifts.
 */

import { person } from "./person";
import { projects, moreWork, tracklaneRoadmap, versionStatus, isLive, isBeingBuilt } from "./work-data";
import { career, currentRole, educationLine, recognition } from "./experience-data";
import { SKILL_GROUPS, STRENGTHS } from "./skills";
import { articles, incidents } from "./writing";

export const SITE = "https://shashankdhiman.in";

/** One line an assistant can quote. */
export const ONE_LINER =
  `${person.name} is a backend and AI engineer in India. At ${currentRole.org} since ${currentRole.since} (now ${currentRole.title}), ` +
  "he builds the APIs, databases, live video and chat, and AI features behind a learning platform used by students and staff every day.";

/**
 * What the work covers, in the words people use when they search for an
 * engineer. Each line is backed by a project on the site.
 */
export const EXPERTISE: { area: string; line: string }[] = [
  {
    area: "Backend engineering",
    line: "APIs, databases, caching and queues that stay fast and correct under load: Node.js, Express, PostgreSQL, Redis, ClickHouse, AWS (Lambda, SQS, S3, DynamoDB).",
  },
  {
    area: "Full-stack engineering",
    line: "Owns features end to end, from the database schema to the React / Next.js interface: the proctoring dashboard, the chat system and Eventify were all built this way.",
  },
  {
    area: "AI engineering",
    line: "Three LLM features in production, behind one layer that handles model routing with fallbacks, rate limits, retries and cost budgets; face and gaze checks with MediaPipe.",
  },
  {
    area: "Live video and chat",
    line: "WebRTC (Mediasoup SFU) for 200+ webcams in one exam, and Socket.IO chat with Redis Pub/Sub for the whole platform.",
  },
  {
    area: "System design",
    line: "Designs for failure first: what happens when the network drops, the browser crashes or a provider goes down. Writes up incidents with evidence.",
  },
];

export const skillsFlat = Array.from(new Set(SKILL_GROUPS.flatMap((g) => g.items)));

/** JSON Resume (jsonresume.org, schema v1). */
export function jsonResume() {
  const jobs = career.filter((c) => c.kind === "job" || c.kind === "promotion");
  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: person.name,
      label: person.role,
      email: person.email,
      url: SITE,
      summary: `${ONE_LINER} ${person.headline}`,
      location: { city: person.location.split(",")[0], countryCode: "IN" },
      profiles: [
        { network: "GitHub", username: person.github.user, url: person.github.url },
        { network: "LinkedIn", url: person.linkedin.url },
        { network: "LeetCode", username: person.leetcode.handle, url: person.leetcode.url },
      ],
    },
    work: jobs
      .slice()
      .reverse()
      .map((c) => ({
        name: c.org,
        position: c.title,
        url: c.href,
        startDate: c.date,
        summary: c.line,
      })),
    projects: [
      ...projects.map((p) => ({
        name: p.title,
        description: p.oneLiner,
        highlights: p.proof.map((r) => `${r.value} ${r.label}: ${r.how}`),
        keywords: p.stack,
        url: `${SITE}/work/${p.slug}`,
        entity: p.org,
        type: !isLive(p.status) ? "in development" : isBeingBuilt(p.status) ? "application, early version" : "application",
      })),
      ...moreWork.map((w) => ({
        name: w.title,
        description: w.line,
        keywords: w.stack,
        url: w.live,
        entity: w.org,
      })),
    ],
    education: [
      {
        institution: educationLine.school,
        area: "Computer Science & Engineering",
        studyType: "B.Tech",
        startDate: "2021",
        endDate: "2025",
        score: educationLine.note,
      },
    ],
    awards: [
      {
        title: `${recognition.award} (${recognition.kind})`,
        date: recognition.issued,
        awarder: recognition.org,
        summary: `${recognition.note} ${recognition.impact.value} ${recognition.impact.unit}.`,
      },
    ],
    skills: [
      ...EXPERTISE.map((e) => ({ name: e.area, keywords: [] as string[] })),
      ...SKILL_GROUPS.map((g) => ({ name: g.label, keywords: g.items })),
    ],
    meta: { canonical: `${SITE}/resume.json`, lastModified: new Date().toISOString().slice(0, 10) },
  };
}

/** Everything an assistant needs, in one markdown document. */
export function fullMarkdown(): string {
  const md: string[] = [];
  md.push(`# ${person.name}: ${person.role}`, "", `> ${ONE_LINER}`, "", person.headline, "");
  md.push("## Expertise", "", ...EXPERTISE.map((e) => `- **${e.area}:** ${e.line}`), "");
  md.push("## Strengths", "", ...STRENGTHS.map((s) => `- **${s.title}.** ${s.line} (${s.tools.join(", ")})`), "");
  md.push("## Skills", "", ...SKILL_GROUPS.map((g) => `- ${g.label}: ${g.items.join(", ")}`), "");
  md.push("## Work");
  for (const p of projects) {
    md.push(
      "",
      `### ${p.title} (${p.org}, ${p.period}, ${p.status.toLowerCase()})`,
      "",
      p.oneLiner,
      "",
      p.summary,
      "",
      ...p.proof.map((r) => `- **${r.value} ${r.label}.** ${r.how}`),
      "",
      `Stack: ${p.stack.join(", ")}. Case study: ${SITE}/work/${p.slug}${p.live ? `. Live: ${p.live}` : ""}${p.repo ? `. Code: ${p.repo}` : ""}`,
    );
  }
  md.push("", "### Smaller pieces", "", ...moreWork.map((w) => `- **${w.title}** (${w.org}, ${w.year}): ${w.line} Stack: ${w.stack.join(", ")}.`), "");
  md.push(
    "## TrackLane roadmap (independent product, live as an early version, built in public)",
    "",
    ...tracklaneRoadmap.map((v) => `- ${v.v} ${v.name} (${versionStatus(v)}): ${v.teaches}`),
    "",
  );
  md.push("## Career", "", ...career.map((c) => `- ${c.date}: ${c.title}, ${c.org}. ${c.line}`), "");
  md.push(
    "## Recognition",
    "",
    `- ${recognition.award}, ${recognition.kind}, ${recognition.org} (${recognition.issued}). ${recognition.note} Impact: ${recognition.impact.value} ${recognition.impact.unit}.`,
    "",
  );
  md.push("## Incident write-ups");
  for (const n of incidents) {
    md.push(
      "",
      `### ${n.title} (${n.date})`,
      "",
      `- What users saw: ${n.what}`,
      `- Why: ${n.why}`,
      `- Fix: ${n.fix}`,
      `- Technical: ${n.technical}`,
    );
  }
  md.push("", "## Long reads", "", ...articles.map((a) => `- [${a.title}](${a.url}) (${a.date}, ${a.minutes} min): ${a.line}`), "");
  md.push(
    "## Education",
    "",
    `- ${educationLine.degree}, ${educationLine.school} (${educationLine.years}, ${educationLine.note})`,
    "",
    "## Links",
    "",
    `- Site: ${SITE}`,
    `- Resume: ${SITE}${person.resumeUrl} (PDF: ${SITE}${person.resumePdf})`,
    `- JSON Resume: ${SITE}/resume.json`,
    `- Email: ${person.email}`,
    `- GitHub: ${person.github.url}`,
    `- LinkedIn: ${person.linkedin.url}`,
    `- LeetCode: ${person.leetcode.url}`,
    "",
  );
  return md.join("\n");
}
