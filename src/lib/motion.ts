/**
 * Motion tokens for Framer Motion, kept in step with globals.css:
 *   EASE_OUT   = --ease-out-expo  (entrances, exits)
 *   EASE_INOUT = --ease-in-out    (things moving on screen)
 */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_INOUT = [0.65, 0, 0.35, 1] as const;

/** Apple-style springs: easy to reason about, low bounce. */
export const SPRING_SNAPPY = { type: "spring", duration: 0.45, bounce: 0.15 } as const;
export const SPRING_SOFT = { type: "spring", duration: 0.8, bounce: 0.12 } as const;
/** For things that follow the pointer. */
export const SPRING_FOLLOW = { stiffness: 260, damping: 22, mass: 0.6 } as const;
