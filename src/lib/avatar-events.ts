export type AvatarReactionKind = "copied" | "sent" | "crash" | "fixed" | "receipt";

export type AvatarReactionDetail = {
  kind: AvatarReactionKind;
  label?: string;
};

export const AVATAR_REACT_EVENT = "avatar:react";

export function emitAvatarReaction(detail: AvatarReactionDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<AvatarReactionDetail>(AVATAR_REACT_EVENT, { detail }));
}
