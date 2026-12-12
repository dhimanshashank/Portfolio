import { fullMarkdown } from "@/lib/profile";

/**
 * /llms-full.txt — the whole portfolio as one markdown document (the long
 * companion to /llms.txt), so an assistant can answer detailed questions
 * about the work without crawling every page.
 */

export const dynamic = "force-static";

export function GET() {
  return new Response(fullMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
