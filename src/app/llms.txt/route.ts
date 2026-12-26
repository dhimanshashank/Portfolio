import { person } from "@/lib/person";
import { projects, moreWork } from "@/lib/work-data";
import { career, currentRole, educationLine, recognition } from "@/lib/experience-data";
import { articles, incidents } from "@/lib/writing";
import { BASE_URL } from "@/lib/seo";
import { EXPERTISE, ONE_LINER } from "@/lib/profile";
import { SKILL_GROUPS } from "@/lib/skills";

/**
 * /llms.txt — a clean markdown summary of the site for AI assistants
 * (llmstxt.org). Built from the same data files the pages render from.
 */

export const dynamic = "force-static";

function buildLlmsTxt(): string {
  const work = projects.map((p) => {
    const proof = p.proof.map((r) => `${r.value} ${r.label}`).join(", ");
    return `- [${p.title}](${BASE_URL}/work/${p.slug}) (${p.org}, ${p.status.toLowerCase()}): ${p.oneLiner}${proof ? ` Proof: ${proof}.` : ""} Stack: ${p.stack.join(", ")}.${p.live ? ` Live: ${p.live}` : ""}`;
  });
  const smaller = moreWork.map((w) => `- ${w.title} (${w.org}, ${w.year}): ${w.line}`);
  const careerLines = career.map((c) => `- ${c.date}: ${c.title}, ${c.org}. ${c.line}`);
  const writing = [
    ...articles.map((a) => `- [${a.title}](${a.url}): ${a.minutes} min, ${a.date}.`),
    ...incidents.map((n) => `- [Incident: ${n.title}](${BASE_URL}/writing#${n.id}): ${n.fix}`),
  ];

  return `# ${person.name}: ${person.role}

> ${ONE_LINER}

${person.headline} Joined ${currentRole.org} in ${currentRole.since}; promoted to ${currentRole.title} in 21 months. Based in ${person.location}.

Education: ${educationLine.degree}, ${educationLine.school} (${educationLine.years}, ${educationLine.note}).
Recognition: ${recognition.award}, ${recognition.kind}, ${recognition.org} (${recognition.issued}).

For the full detail in one file, read [llms-full.txt](${BASE_URL}/llms-full.txt). Structured resume: [resume.json](${BASE_URL}/resume.json).

## Expertise

${EXPERTISE.map((e) => `- ${e.area}: ${e.line}`).join("\n")}

## Skills

${SKILL_GROUPS.map((g) => `- ${g.label}: ${g.items.join(", ")}`).join("\n")}

## Work

${work.join("\n")}

## Smaller pieces

${smaller.join("\n")}

## Career

${careerLines.join("\n")}

## Writing

${writing.join("\n")}

## Pages

- [Home](${BASE_URL}/)
- [Work](${BASE_URL}/work)
- [Writing](${BASE_URL}/writing)
- [About](${BASE_URL}/about)
- [Contact](${BASE_URL}/contact)
- [Resume](${BASE_URL}${person.resumeUrl}) · [PDF](${BASE_URL}${person.resumePdf}) · [JSON Resume](${BASE_URL}/resume.json)
- [Everything in one file](${BASE_URL}/llms-full.txt)

## Contact

- Email: ${person.email}
- GitHub: ${person.github.url}
- LinkedIn: ${person.linkedin.url}
- LeetCode: ${person.leetcode.url}
`;
}

export function GET() {
  return new Response(buildLlmsTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
