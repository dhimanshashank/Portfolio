/**
 * Canonical contact / identity. Every component imports from here.
 * If a URL, handle or title changes, change it once.
 *
 * Role wording matches public/Shashank_Resume.pdf: "Software Engineer ·
 * Backend & AI". The current job title is Executive Software Developer.
 */

export const person = {
  name: "Shashank Dhiman",
  firstName: "Shashank",
  role: "Software Engineer · Backend & AI",
  roleShort: "Backend & AI engineer",
  title: "Executive Software Developer",
  company: "Masters' Union",
  headline:
    "I build backend systems that hold up when hundreds of people use them at once, and AI features people actually use.",
  location: "Jalandhar, India",
  locationDetail: "Replies within a day",
  email: "contact@shashankdhiman.in",
  phone: "+91 88476 80989",
  /** The in-site resume viewer (with a download button). Link here, not to the PDF. */
  resumeUrl: "/resume",
  /** The PDF itself, served by the site so the viewer can read it. */
  resumePdf: "/Shashank_Resume.pdf",

  github: {
    url: "https://github.com/dhimanshashank",
    handle: "@dhimanshashank",
    user: "dhimanshashank",
  },
  linkedin: {
    url: "https://www.linkedin.com/in/shashankdhiman-in/",
    label: "LinkedIn",
  },
  leetcode: {
    url: "https://leetcode.com/u/shashankdhiman/",
    label: "LeetCode",
    handle: "shashankdhiman",
  },
  blog: {
    proctoringSystem:
      "https://dhimanshashank.github.io/proctoring-system-architecture/",
  },
} as const;
