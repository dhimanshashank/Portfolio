/**
 * Writing: long pieces (hosted elsewhere for now) and short incident notes
 * written on this site. Newest first. Adding one = one object.
 */

import { person } from "./person";

export type Article = {
  title: string;
  line: string;
  url: string;
  date: string;
  minutes: number;
};

export const articles: Article[] = [
  {
    title: "How we built an AI proctoring system, and watched it collapse at five users",
    line: "The full story behind the proctoring case study: three designs, the race conditions, and the dashboard rebuild.",
    url: person.blog.proctoringSystem,
    date: "Sep 2025",
    minutes: 24,
  },
];

export type Incident = {
  id: string;
  date: string;
  title: string;
  /** Plain words: what users saw. */
  what: string;
  /** Plain words: why. */
  why: string;
  /** Plain words: the fix. */
  fix: string;
  /** For engineers. */
  evidence: string;
  technical: string;
  tags: string[];
  /** Optional editorial illustration (16:9 graphite pencil sketch on white). */
  art?: { src: string; alt: string };
};

export const incidents: Incident[] = [
  {
    id: "lost-recordings",
    date: "May 2026",
    title: "A hard reload could lose an exam recording forever.",
    art: {
      src: "/art/incident-recordings.webp",
      alt: "Pencil sketch of separate short filmstrip segments arcing neatly into an open archive box with a single burnt-orange splice clip",
    },
    what: "Exam video was uploaded in pieces while the student worked. If the browser crashed or the student hard-reloaded before pressing submit, the whole recording was gone.",
    why: "The pieces only become one playable file when the upload is told it's finished, and that only happened on submit. No submit, no file: the pieces sat in storage, unusable.",
    fix: "Now the video is saved as separate 30-second files, each one complete and playable the moment it lands. Ten minutes after the exam ends, a background job joins whatever arrived. Even after a full crash, reviewers get the recording up to that moment.",
    evidence:
      "$ aws s3api list-multipart-uploads --bucket proctoring-prod\n  UploadId : a3f9...c2d1   State : in-progress\n  Parts    : 14 uploaded\n  Object   : <does not exist — 404>",
    technical:
      "One S3 multipart upload per session, completed by CompleteMultipartUpload on submit. Until then the parts produce a 404 on GET, with no server-side recovery hook. Replaced with independent 30-second PutObject segments and a BullMQ job that merges them 10 minutes after quiz end.",
    tags: ["AWS S3", "MediaRecorder", "BullMQ", "Node.js"],
  },
  {
    id: "chat-n-plus-one-hotpath",
    date: "Nov 2025",
    title: "Opening chat fired twenty database queries for one screen.",
    art: {
      src: "/art/incident-chat-n1.webp",
      alt: "Pencil sketch of fifteen tangled message arrows funneling through an orange-banded cache box into three calm lines feeding a database",
    },
    what: "As more cohorts moved into the platform's chat, loading the conversation list, unread badges and online dots noticeably slowed down.",
    why: "Two issues stacked up on the hottest endpoints: every online-status heartbeat and unread count hit PostgreSQL directly, and loading twenty conversations triggered separate queries for each sender and attachment.",
    fix: "Moved online presence into a Redis sorted set (timestamp as score) and cached hot conversation lists in Redis, then batched sender and attachment lookups per tick with DataLoader. Server reply times dropped 70%, database load fell about 40%, and history round-trips dropped 60%.",
    evidence:
      "GET /api/chat/conversations (20 threads)\n  before : 21 SQL queries · presence + unread from PostgreSQL\n  after  : 3 batched queries via DataLoader · presence via Redis ZRANGEBYSCORE\n  impact : −70% API latency · ~−40% DB load · −60% round-trips",
    technical:
      "Heartbeats write ZADD presence:online <ts> <userId>; online lookups run a single ZRANGEBYSCORE without touching Postgres. Per-request DataLoader instances coalesce N+1 sender/attachment fetches, paired with keyset pagination on (conversation_id, created_at DESC, id DESC).",
    tags: ["Redis", "PostgreSQL", "DataLoader", "Socket.IO", "Node.js"],
  },
  {
    id: "dashboard-redraw-storm",
    date: "Sep 2025",
    title: "One student's alert redrew all 200 tiles on the reviewer's screen.",
    art: {
      src: "/art/incident-redraw-storm.webp",
      alt: "Pencil sketch of an isometric wall of monitor tiles where a single tile lifts forward in burnt orange while the rest stay still",
    },
    what: "During a large live exam, the reviewer's monitoring grid lagged badly. Suspicion flags took almost a second to show up even after the backend was fast.",
    why: "All 200 live student scores lived inside one shared React state map. With scores arriving dozens of times per second, every single update re-rendered the entire 200-tile grid.",
    fix: "Moved live scores into an external store outside React state and subscribed each tile only to its own student ID via useSyncExternalStore. Redraws per update dropped from 200 tiles to 1, and flag-to-screen latency fell from 820ms to 110ms.",
    evidence:
      "Reviewer grid under 200 concurrent students (~80 score events/sec)\n  before : 200 tile redraws / event · 820ms flag-to-screen\n  after  : 1 tile redraw / event    · 110ms flag-to-screen",
    technical:
      "Replaced top-level React state updates with a plain Map-backed external store emitting per-studentId listeners consumed through useSyncExternalStore. Grid parent never re-renders on high-frequency Socket.IO ticks.",
    tags: ["React", "useSyncExternalStore", "Socket.IO", "Performance"],
  },
];

/** Write-ups that are planned, shown honestly as "coming". */
export const upcoming = [
  "TrackLane v0.1: sign-in with server-side sessions, and why the database stores only a hash of each token",
  "TrackLane v0.2: an append-only history, and what row-level security cost in query time",
];
