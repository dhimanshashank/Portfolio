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
};

export const incidents: Incident[] = [
  {
    id: "lost-recordings",
    date: "May 2026",
    title: "A hard reload could lose an exam recording forever.",
    what: "Exam video was uploaded in pieces while the student worked. If the browser crashed or the student hard-reloaded before pressing submit, the whole recording was gone.",
    why: "The pieces only become one playable file when the upload is told it's finished, and that only happened on submit. No submit, no file: the pieces sat in storage, unusable.",
    fix: "Now the video is saved as separate 30-second files, each one complete and playable the moment it lands. Ten minutes after the exam ends, a background job joins whatever arrived. Even after a full crash, reviewers get the recording up to that moment.",
    evidence:
      "$ aws s3api list-multipart-uploads --bucket proctoring-prod\n  UploadId : a3f9...c2d1   State : in-progress\n  Parts    : 14 uploaded\n  Object   : <does not exist — 404>",
    technical:
      "One S3 multipart upload per session, completed by CompleteMultipartUpload on submit. Until then the parts produce a 404 on GET, with no server-side recovery hook. Replaced with independent 30-second PutObject segments and a BullMQ job that merges them 10 minutes after quiz end.",
    tags: ["AWS S3", "MediaRecorder", "BullMQ", "Node.js"],
  },
];

/** Write-ups that are planned, shown honestly as "coming". */
export const upcoming = [
  "Tracklane v0.1: sign-in with rotating refresh tokens, and the number that shows it works",
  "Tracklane v0.2: an append-only history, and what row-level security cost in query time",
];
