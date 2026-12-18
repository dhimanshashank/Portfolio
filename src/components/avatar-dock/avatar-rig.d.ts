import type * as THREE from "three";

export type AvatarClip =
  | "idle"
  | "walk"
  | "wave"
  | "cheer"
  | "stand-to-sit"
  | "sit-idle"
  | "sit-to-type"
  | "type"
  | "sip"
  | "sit-to-stand";

export type AvatarExpr =
  | "neutral"
  | "happy"
  | "laugh"
  | "surprised"
  | "focused"
  | "thinking"
  | "wink"
  | "sad"
  | "talk"
  | "content"
  | "sleepy";

export interface Avatar {
  root: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  readonly clipName: string | null;
  props: Record<string, { obj: THREE.Object3D | undefined; on: boolean; k: number }>;
  autoProps: boolean;
  matchExpr: boolean;
  headFollow: boolean;
  gazeMode: "camera" | "target" | "wander";
  gazeTarget: THREE.Vector3;
  setLook(opts: { hood?: string; jeans?: string; shoes?: string }): void;
  setExpr(name: AvatarExpr): void;
  play(name: AvatarClip, fade?: number, timeScale?: number): THREE.AnimationAction | null;
  /** Lip-syncs the text (mouth shapes only unless `voice` is true). */
  say(text: string, voice?: boolean): void;
  update(dt: number, camera: THREE.Camera): void;
}

export function loadAvatar(opts: {
  url: string;
  maskUrl: string;
  onProgress?: (e: ProgressEvent) => void;
}): Promise<Avatar>;
