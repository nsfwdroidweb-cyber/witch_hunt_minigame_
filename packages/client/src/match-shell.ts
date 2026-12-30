/**
 * Minimal shell helpers for embedded views (e.g. Reddit Devvit) that inject a MatchTransport.
 * Full droplet UI remains in main.ts; Devvit mounts game.tsx with the same transport interface.
 */
export type {
  MatchClientView,
  MatchTransport,
  MatchSessionInfo,
  PublicEnvelope,
  PrivateEnvelope,
} from "@witch-hunt/shared";
export {
  emptyMatchClientView,
  devvitStateToPublicEnvelope,
  devvitPrivateToEnvelope,
} from "@witch-hunt/shared";

export function formatMatchPhaseLabel(
  phase: string,
  subphase: string | null | undefined
): string {
  if (subphase) return `${phase} · ${subphase}`;
  return phase;
}