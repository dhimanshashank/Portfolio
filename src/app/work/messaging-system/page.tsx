import type { Metadata } from "next";
import { projectById, R } from "@/lib/work-data";
import { caseStudyGraph } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { ProofNumber } from "@/components/receipt/receipt";
import { CaseHeader, DocSection, BeforeAfter, ForEngineers, CodeBlock, NextCase } from "@/components/case/case-parts";
import { RoomsDemo } from "@/components/case/rooms-demo";
import { PaginationDemo } from "@/components/case/pagination-demo";
import { ZoomFigure } from "@/components/case/zoom-figure";

export const metadata: Metadata = {
  title: "Chat for a learning platform: four kinds of conversation, one system",
  description:
    "Private questions, study groups, class discussions and announcements on one chat system. Replies 70% faster, messages delivered in under 100ms.",
  alternates: { canonical: "/work/messaging-system" },
};

export default function MessagingCase() {
  const p = projectById("messaging")!;
  return (
    <article>
      <JsonLd data={caseStudyGraph("messaging")} />
      <CaseHeader project={p} kicker="Case study · about 4 minutes" />

      <DocSection n="01" label="The problem" title="Four kinds of conversation.">
        <p>
          A student asking a private question. A small group working through a problem together. A whole class
          discussing a topic with their teacher. Someone announcing something to everyone at once.
        </p>
        <p>
          Those are four separate UI surfaces, so the obvious move was shipping four small modules. Keeping them on one
          shared engine took a bit more upfront schema work and saved months of duplicate maintenance.
        </p>
      </DocSection>

      <DocSection n="02" label="The decision" title="One delivery path for all four.">
        <p>
          Whether you send a private message or an announcement to the whole campus, it travels the same path. Only
          who receives it changes.
        </p>
        <p>
          That choice made every later feature straightforward: read receipts, mentions, replies, and attachments were
          written once and automatically worked across DMs, study groups, classes, and announcements.
        </p>
      </DocSection>

      <DocSection n="03" label="How delivery works" title="Everyone sits in two rooms." id="delivery">
        <p>
          When you sign in, you join your own room: that&apos;s where your badges and unread counts arrive. When you
          open a chat, you also join that chat&apos;s room and see messages the moment they&apos;re sent, in{" "}
          <ProofNumber receipt={R.delivery}>under 100ms</ProofNumber>.
        </p>
        <p>
          The small detail I like most: if you&apos;re already looking at the chat when a message comes in, it arrives
          already read. Nobody notices it until it&apos;s missing.
        </p>
        <RoomsDemo />
      </DocSection>

      <DocSection n="04" label="Staying fast" title="Who's online, without asking the database." id="presence">
        <p>
          &ldquo;Who&apos;s online&rdquo;, unread counts and the conversation list are asked for constantly. Answering
          them from the main database every time was the slow part, so they moved into a fast in-memory store. Server
          replies got <ProofNumber receipt={R.chatLatency}>70% faster</ProofNumber> and the database did about 40%
          less work.
        </p>
        <ForEngineers>
          <p>
            Presence is a Redis sorted set: each heartbeat is a <code>ZADD</code> with the timestamp as the score, so
            &ldquo;who&apos;s online&rdquo; is one range query and stale entries age out by score with no cleanup job.
            Presence reads never touch PostgreSQL.
          </p>
          <CodeBlock
            filename="presence.redis.ts"
            code={`const PRESENCE_KEY = "presence:online";
const ACTIVE_WINDOW_MS = 45_000;

export async function recordHeartbeat(userId: string) {
  await redis.zadd(PRESENCE_KEY, Date.now(), userId);
}

export async function getOnlineUserIds() {
  const cutoff = Date.now() - ACTIVE_WINDOW_MS;
  return redis.zrangebyscore(PRESENCE_KEY, cutoff, "+inf");
}`}
            note="Stale members are swept periodically with ZREMRANGEBYSCORE instead of managing per-user TTL keys."
          />
        </ForEngineers>
      </DocSection>

      <DocSection n="05" label="Chat history" title="Scrolling back stays fast, however far you go." id="history">
        <p>
          The usual way of loading older messages gets slower the further back you scroll, and messages can shift
          while new ones arrive. Instead, each page asks for &ldquo;the messages before this one&rdquo;, which costs
          the same on page fifty as on page one.
        </p>
        <p>
          Loading twenty conversations also used to mean twenty extra trips to the database for senders and
          attachments. Those are now batched into one trip per kind of data:{" "}
          <ProofNumber receipt={R.roundTrips}>60% fewer round-trips</ProofNumber>.
        </p>
        <PaginationDemo />
        <ForEngineers>
          <p>
            Keyset pagination instead of <code>OFFSET</code>: remember the last message id, query for what came before
            it, and let the index do the work. DataLoader collapses the N+1 lookups for senders and attachments into one
            batched query per entity type within a tick.
          </p>
          <CodeBlock
            filename="messages.repo.sql"
            code={`-- Index: (conversation_id, created_at DESC, id DESC)
SELECT id, sender_id, body, created_at
FROM messages
WHERE conversation_id = $1
  AND (created_at, id) < ($2, $3)
ORDER BY created_at DESC, id DESC
LIMIT 50;`}
            note="Constant index seek at any scroll depth, and rows don't shift when new messages arrive."
          />
        </ForEngineers>
      </DocSection>

      <DocSection n="06" label="Results" title="What changed, measured." wide>
        <BeforeAfter
          rows={[
            { label: "Chat server reply time", before: "baseline", after: "−70%", receipt: R.chatLatency },
            { label: "Database round-trips for history", before: "baseline", after: "−60%", receipt: R.roundTrips },
            { label: "Database load", before: "baseline", after: "about −40%" },
            { label: "Message delivery", before: "—", after: "<100ms", receipt: R.delivery },
          ]}
        />
      </DocSection>

      <DocSection n="07" label="Architecture" title="The whole system on one page." wide>
        {p.diagram && (
          <ZoomFigure
            src={p.diagram.src}
            alt={p.diagram.alt}
            width={p.diagram.width}
            height={p.diagram.height}
            caption="Chat system in production"
          />
        )}
      </DocSection>

      <NextCase
        href="/work/tracklane"
        title="Tracklane"
        line="The product I'm building in public, one tested and deployed version at a time."
      />
    </article>
  );
}
