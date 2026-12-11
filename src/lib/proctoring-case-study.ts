/**
 * Proctoring case study: the code snippets. Everything else is written in
 * the page itself. Source write-up:
 * https://dhimanshashank.github.io/proctoring-system-architecture/
 */

export const caseCode = [
  {
    filename: "frame_loop.py",
    language: "python",
    context:
      "Why it broke: each analyzed frame blocks the event loop for 50–140ms. At five concurrent streams there isn't enough wall-clock left in a second to do the work.",
    code: `# get_comprehensive_analysis() is BLOCKING — 50–140ms per frame.
# At 5 concurrent streams, the event loop runs out of time.

while not stop_token.is_set():
    frame = await track.recv()
    bgr = _video_frame_to_bgr(frame)

    analysis = await asyncio.to_thread(
        engine.get_comprehensive_analysis, bgr
    )`,
  },
  {
    filename: "scoreStore.ts",
    language: "typescript",
    context:
      "How the admin dashboard survived 80 score updates per second: scores live outside React state. Only the one tile subscribed to a given student re-renders.",
    code: `// External store — writes do not trigger React re-renders.
const useStudentScore = (studentId: string) => {
  const subscribe = useCallback(
    (cb) => scoreStore.subscribeForId(studentId, cb),
    [studentId],
  );
  const getSnapshot = () => scoreStore.getScoreForId(studentId);

  // Only re-renders when THIS student's score changes.
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};`,
  },
] as const;
