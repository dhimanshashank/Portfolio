/**
 * Structured-data (JSON-LD) builders — one source of truth for schema.org.
 *
 * Everything derives from person.ts / work-data.ts so schema never drifts
 * from the visible site. Entities carry stable @id anchors (#person,
 * #website) so search engines and answer engines can join the graph across
 * pages instead of seeing disconnected blobs.
 */

import { person } from "@/lib/person";
import { projects, moreWork, type Project } from "@/lib/work-data";
import { currentRole, educationLine, recognition } from "@/lib/experience-data";
import { EXPERTISE, ONE_LINER, skillsFlat } from "@/lib/profile";

export const BASE_URL = "https://shashankdhiman.in";

const PERSON_ID = `${BASE_URL}/#person`;
const WEBSITE_ID = `${BASE_URL}/#website`;

/** Enriched Person node — referenced by @id from every other entity. */
function personNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: person.name,
    givenName: person.firstName,
    familyName: person.name.split(" ").slice(1).join(" "),
    url: BASE_URL,
    image: `${BASE_URL}/opengraph-image.jpg`,
    jobTitle: currentRole.title,
    description: ONE_LINER,
    disambiguatingDescription:
      "Software engineer (backend, full-stack and AI) at Masters' Union, India. Built online exam proctoring for 200+ students at once, three AI features in daily use, and the chat system for the whole learning platform.",
    hasOccupation: {
      "@type": "Occupation",
      name: "Software Engineer (Backend & AI)",
      alternateName: ["Backend Engineer", "Full-stack Engineer", "AI Engineer"],
      occupationalCategory: "15-1252.00 Software Developers",
      description: EXPERTISE.map((e) => `${e.area}: ${e.line}`).join(" "),
      skills: skillsFlat.join(", "),
      occupationLocation: { "@type": "Country", name: "India" },
    },
    award: `${recognition.award}, ${recognition.kind}, ${recognition.org} (${recognition.issued})`,
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "degree",
      name: educationLine.degree,
      recognizedBy: { "@type": "CollegeOrUniversity", name: educationLine.school },
    },
    subjectOf: [
      { "@type": "DigitalDocument", name: "Resume (PDF)", url: `${BASE_URL}${person.resumePdf}`, encodingFormat: "application/pdf" },
      { "@type": "Dataset", name: "Resume (JSON Resume)", url: `${BASE_URL}/resume.json`, encodingFormat: "application/json" },
    ],
    email: `mailto:${person.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Gurugram",
      addressRegion: "Haryana",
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
      "Full-stack Development",
      "AI Engineering",
      "LLM Integration",
      "System Design",
      "Distributed Systems",
      "API Design",
      "Database Performance",
      "Event-driven Architecture",
      "WebRTC",
      "WebSockets",
      ...skillsFlat,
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
        abstract: p.summary,
        url,
        ...(p.caseArt ? { image: p.caseArt } : {}),
        about: p.proof.map((r) => `${r.value} ${r.label}`),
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

/** Home is the profile page (schema.org ProfilePage, which Google reads for people). */
export function profilePageGraph() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${BASE_URL}/#profile`,
    url: BASE_URL,
    name: `${person.name}: ${person.role}`,
    mainEntity: { "@id": PERSON_ID },
    isPartOf: { "@id": WEBSITE_ID },
    dateModified: new Date().toISOString(),
    inLanguage: "en",
  };
}

/** /work: the projects as a list, each tied back to the person. */
export function workGraph() {
  const items = [
    ...projects.map((p) => ({
      "@type": "CreativeWork",
      name: p.title,
      description: `${p.oneLiner} ${p.proof.map((r) => `${r.value} ${r.label}.`).join(" ")}`,
      url: `${BASE_URL}/work/${p.slug}`,
      creator: { "@id": PERSON_ID },
      keywords: p.stack.join(", "),
      ...(p.art ? { image: p.art } : {}),
    })),
    ...moreWork.map((w) => ({
      "@type": "CreativeWork",
      name: w.title,
      description: w.line,
      ...(w.live ? { url: w.live } : {}),
      creator: { "@id": PERSON_ID },
      keywords: w.stack.join(", "),
    })),
  ];
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${BASE_URL}/work#page`,
    url: `${BASE_URL}/work`,
    name: `Work by ${person.name}`,
    about: { "@id": PERSON_ID },
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, item })),
    },
  };
}
