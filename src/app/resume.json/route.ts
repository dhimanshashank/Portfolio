import { jsonResume } from "@/lib/profile";

/**
 * /resume.json — the resume as JSON Resume (jsonresume.org), for AI agents,
 * applicant-tracking tools and anything else that reads structured data.
 */

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(jsonResume(), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
