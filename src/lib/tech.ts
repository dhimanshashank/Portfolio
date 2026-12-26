import { BRANDS } from "./tech-brands";

/** One technology as the site shows it: a logo (or drawn glyph) and a colour. */
export type Tech = {
  name: string;
  /** "fill" = one-colour brand logo path; "stroke" = drawn line glyph. */
  style: "fill" | "stroke";
  path: string;
  hex: string;
  /** Full-colour logo file (Devicon, MIT) in /public/tech, when there is one. */
  logo?: string;
};

/** Full-colour Devicon logos, keyed like BRANDS / glyphs. */
const LOGOS: Partial<Record<string, string>> = {
  node: "nodejs", express: "express", socketio: "socketio", postgres: "postgresql",
  redis: "redis", mongodb: "mongodb", docker: "docker", git: "git",
  typescript: "typescript", javascript: "javascript", java: "java", python: "python",
  react: "react", next: "nextjs", redux: "redux", tailwind: "tailwindcss",
  clickhouse: "clickhouse", "g:table": "dynamodb", "g:cloud": "aws",
};

const AWS = "#E3861A";
const IDEA = "#CE4A0D";

/** Line glyphs (24×24, drawn with a 1.6 stroke) for things with no logo. */
const GLYPHS = {
  api: "M8 4C6 4 5 5 5 7v2c0 1.5-1 2.5-2 3 1 .5 2 1.5 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.5 1 2.5 2 3-1 .5-2 1.5-2 3v2c0 2-1 3-3 3",
  services: "M4 4h6v6H4zM14 4h6v6h-6zM9 14h6v6H9zM7 10v2h10v-2M12 12v2",
  lambda: "M5 20 11 9M8 4h2.5c1 0 1.6.5 2 1.3L19 20",
  queue: "M3 8h4v8H3zM10 8h4v8h-4zM17 8h4v8h-4z",
  bucket: "M4 6c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2zM4 6l2 13c.2 1 2.8 1.8 6 1.8s5.8-.8 6-1.8L20 6",
  table: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  cloud: "M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z",
  loop: "M4 12c0-2.2 1.8-4 4-4 4 0 4 8 8 8 2.2 0 4-1.8 4-4s-1.8-4-4-4c-4 0-4 8-8 8-2.2 0-4-1.8-4-4z",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6z",
  spark: "M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7zM19 16c.2 1.6.8 2.2 2 2.4-1.2.2-1.8.8-2 2.4",
  prompt: "M3 5h18v14H3zM7 10l3 2-3 2M12 15h5",
  sql: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14",
  broadcast: "M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M8 8.5a5 5 0 0 0 0 7M16 8.5a5 5 0 0 1 0 7M5 6a8.5 8.5 0 0 0 0 12M19 6a8.5 8.5 0 0 1 0 12",
  hub: "M9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M4 5.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M17 5.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M4 18.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M17 18.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M6.5 7l3.5 3.5M17.5 7 14 10.5M6.5 17l3.5-3.5M17.5 17 14 13.5",
  chat: "M4 5h11v8H8l-4 3zM9 15v2h7l4 3V9h-3",
  layers: "M12 4 3 8.5l9 4.5 9-4.5zM3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5",
} as const;

type Key = keyof typeof BRANDS | `g:${keyof typeof GLYPHS}`;

/** Every name used on the site (lower-cased), pointing at its icon. */
const NAMES: Record<string, Key> = {
  "node.js": "node",
  "express.js": "express",
  "socket.io": "socketio",
  postgresql: "postgres",
  redis: "redis",
  clickhouse: "clickhouse",
  mongodb: "mongodb",
  webrtc: "webrtc",
  "webrtc (mediasoup)": "webrtc",
  mediapipe: "mediapipe",
  openrouter: "openrouter",
  "openrouter api": "openrouter",
  docker: "docker",
  git: "git",
  typescript: "typescript",
  "javascript (es6+)": "javascript",
  javascript: "javascript",
  java: "java",
  python: "python",
  react: "react",
  "react.js": "react",
  "next.js": "next",
  "redux toolkit": "redux",
  "tailwind css": "tailwind",
  "tanstack query": "tanstack",
  mcp: "mcp",
  fastify: "g:api",
  "rest api design": "g:api",
  microservices: "g:services",
  "serverless (aws lambda)": "g:lambda",
  "aws lambda": "g:lambda",
  sqs: "g:queue",
  s3: "g:bucket",
  dynamodb: "g:table",
  "aws (lambda, sqs, s3, dynamodb)": "g:cloud",
  "ci/cd": "g:loop",
  "event-driven architecture": "g:bolt",
  "event-driven design": "g:bolt",
  "llm apis": "g:spark",
  "llm api integration": "g:spark",
  "prompt design": "g:prompt",
  sql: "g:sql",
  "redis pub/sub": "g:broadcast",
  "mediasoup sfu": "g:hub",
  "multi-turn context": "g:chat",
  dataloader: "g:layers",
  n8n: "g:loop",
};

const AWS_GLYPHS = new Set(["lambda", "queue", "bucket", "table", "cloud"]);

export function techFor(name: string): Tech | null {
  const key = NAMES[name.trim().toLowerCase()];
  if (!key) return null;
  if (key.startsWith("g:")) {
    const g = key.slice(2) as keyof typeof GLYPHS;
    const file = LOGOS[key];
    return { name, style: "stroke", path: GLYPHS[g], hex: AWS_GLYPHS.has(g) ? AWS : IDEA, logo: file && `/tech/${file}.svg` };
  }
  const b = BRANDS[key as keyof typeof BRANDS];
  const file = LOGOS[key];
  return { name, style: "fill", path: b.path, hex: b.hex, logo: file && `/tech/${file}.svg` };
}

/** Text colour that reads on top of a brand colour. */
export function onColor(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 160 ? "#121110" : "#FFFFFF";
}
