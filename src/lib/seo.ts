/**
 * Structured-data (JSON-LD) builders — one source of truth for schema.org.
 *
 * Everything derives from person.ts / work-data.ts so schema never drifts
 * from the visible site. Entities carry stable @id anchors (#person,
 * #website) so search engines and answer engines can join the graph across
 * pages instead of seeing disconnected blobs.
 */

import { person } from "@/lib/person";
import { projects, type Project } from "@/lib/work-data";
import { currentRole, educationLine } from "@/lib/experience-data";

export const BASE_URL = "https://shashankdhiman.in";

const PERSON_ID = `${BASE_URL}/#person`;
const WEBSITE_ID = `${BASE_URL}/#website`;

/** Enriched Person node — referenced by @id from every other entity. */
function personNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: person.name,
    url: BASE_URL,
    image: `${BASE_URL}/opengraph-image.jpg`,
    jobTitle: currentRole.title,
    description:
      "Backend and AI engineer based in Jalandhar, India, with 2 years in production at Masters' Union: online exam proctoring for 200+ students, three AI features in daily use, and a chat system for the whole learning platform.",
    email: `mailto:${person.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Jalandhar",
      addressCountry: "IN",
    },
    worksFor: {
      "@type": "Organization",
      name: currentRole.org,
      url: currentRole.orgUrl,
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: educationLine.school,
    },
    sameAs: [person.github.url, person.linkedin.url, person.leetcode.url],
    knowsAbout: [
      "Backend Engineering",
      "Node.js",
      "PostgreSQL",
      "Redis",
      "System Design",
      "Distributed Systems",
      "WebRTC",
      "WebSockets",
      "Event-driven Architecture",
      "LLM Integration",
      "AI Engineering",
      "AWS",
    ],
  };
}

/** Site-wide graph — rendered once in the root layout. */
export function siteGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: BASE_URL,
        name: person.name,
        description:
          "Portfolio of Shashank Dhiman, backend and AI engineer.",
        publisher: { "@id": PERSON_ID },
        inLanguage: "en",
      },
    ],
  };
}

/** Case-study graph — TechArticle + breadcrumbs for a /work/<slug> page. */
export function caseStudyGraph(projectId: string) {
  const p = projects.find((x) => x.id === projectId) as Project;
  const url = `${BASE_URL}/work/${p.slug}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${url}/#article`,
        headline: p.title,
        description: p.oneLiner,
        url,
        author: { "@id": PERSON_ID },
        keywords: p.stack.join(", "),
        isPartOf: { "@id": WEBSITE_ID },
        inLanguage: "en",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Work", item: `${BASE_URL}/work` },
          { "@type": "ListItem", position: 3, name: p.title, item: url },
        ],
      },
    ],
  };
}
