/**
 * Strengths and skills.
 *
 * STRENGTHS lead with what the work does for people, in plain words; the
 * tool names follow in small type for recruiters and keyword filters.
 * SKILL_GROUPS is the full list, worded as on the resume, for /about and
 * the command terminal.
 */

export type Strength = {
  title: string;
  line: string;
  tools: string[];
};

export const STRENGTHS: Strength[] = [
  {
    title: "APIs and databases that stay fast",
    line: "Indexes, caching and batching chosen from how the data is actually used, then measured before and after.",
    tools: ["Node.js", "PostgreSQL", "Redis", "ClickHouse", "REST API design"],
  },
  {
    title: "Chat and live features",
    line: "Video, chat and live updates for hundreds of people at once, built so one slow user can't slow down everyone else.",
    tools: ["WebRTC", "Socket.IO", "Redis Pub/Sub", "Event-driven design"],
  },
  {
    title: "AI features with guardrails",
    line: "Model calls treated like any unreliable dependency: routed, rate-limited, retried and kept within budget.",
    tools: ["OpenRouter", "LLM APIs", "Prompt design", "MediaPipe"],
  },
  {
    title: "Cloud plumbing",
    line: "Queues, functions and storage on AWS, wired so a crash loses as little as possible.",
    tools: ["AWS Lambda", "SQS", "S3", "DynamoDB", "Docker", "CI/CD"],
  },
];

export type SkillGroup = { label: string; items: string[] };

export const SKILL_GROUPS: SkillGroup[] = [
  { label: "Backend", items: ["Node.js", "Express.js", "Socket.IO", "REST API Design", "Microservices", "Serverless (AWS Lambda)"] },
  { label: "Databases", items: ["PostgreSQL", "Redis", "ClickHouse", "MongoDB", "DynamoDB"] },
  { label: "Live systems", items: ["WebRTC", "Mediasoup SFU", "Redis Pub/Sub", "MediaPipe", "Event-Driven Architecture"] },
  { label: "AI and cloud", items: ["OpenRouter API", "LLM API Integration", "Prompt design", "Multi-turn context", "MCP", "AWS (Lambda, SQS, S3, DynamoDB)", "n8n", "Docker", "CI/CD", "Git"] },
  { label: "Languages", items: ["TypeScript", "JavaScript (ES6+)", "Java", "Python", "SQL"] },
  { label: "Frontend", items: ["React.js", "Next.js", "TanStack Query", "Redux Toolkit", "Tailwind CSS"] },
];
