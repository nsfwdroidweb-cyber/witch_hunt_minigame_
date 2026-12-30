import type { PublicEnvelope } from "@witch-hunt/shared";

export function phaseEndsAtMs(publicState: PublicEnvelope | null): number | null {
  if (!publicState) return null;
  if (publicState.phase === "day") {
    return (
      publicState.day.voteEndsAtMs ??
      publicState.day.hagCastEndsAtMs ??
      publicState.day.discussionEndsAtMs ??
      null
    );
  }
  if (publicState.phase === "night") {
    return publicState.night.stepEndsAtMs ?? null;
  }
  return null;
}

export function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function bannerForPhase(publicState: PublicEnvelope | null): string {
  if (!publicState) return "Connecting…";
  switch (publicState.phase) {
    case "lobby":
      return "Lobby";
    case "deal":
      return "Assigning the WITCH!";
    case "dawn":
      return "Dawn";
    case "night":
      return "NIGHT";
    case "day":
      if (publicState.day.subphase === "vote") return "VOTING";
      if (publicState.day.subphase === "hag_cast") return "Day - Village Hag";
      return "DAY";
    case "ended":
      return publicState.winner
        ? `Game over — ${publicState.winner.winner} win`
        : "Game over";
    default:
      return String(publicState.phase);
  }
}