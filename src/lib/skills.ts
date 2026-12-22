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
    title: "Fast APIs and database queries",
    line: "Composite indexes, keyset pagination, Redis hot caches, and DataLoader batching, backed by before/after latency traces.",
    tools: ["Node.js", "PostgreSQL", "Redis", "ClickHouse", "REST API design"],
  },
  {
    title: "Realtime video and messaging",
    line: "Mediasoup SFU rooms, Socket.IO presence, and isolated UI subscriptions built so 200 concurrent users stay smooth.",
    tools: ["WebRTC", "Socket.IO", "Redis Pub/Sub", "Event-driven design"],
  },
  {
    title: "AI features that survive a model outage",
    line: "Centralized OpenRouter gateways with fallback models, token budgets, strict output validation, and browser-side MediaPipe inference.",
    tools: ["OpenRouter", "LLM APIs", "Prompt design", "MediaPipe"],
  },
  {
    title: "Crash-safe cloud workflows",
    line: "Chunked S3 uploads, SQS/BullMQ workers, and AWS Lambda pipelines designed so browser reloads or dropped sockets don't lose data.",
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
