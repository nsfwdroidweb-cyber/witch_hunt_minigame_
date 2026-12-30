import type { PrivateEnvelope, PublicEnvelope } from "@witch-hunt/shared";

export type SeatTileVariant =
  | "empty"
  | "self"
  | "greyed"
  | "vote-target"
  | "ability-target"
  | "chosen";

export function isCovenKillVotingActive(
  publicState: PublicEnvelope | null,
  privateState: PrivateEnvelope | null
): boolean {
  return Boolean(
    publicState?.phase === "night" &&
      publicState.night.covenKillActive &&
      privateState?.faction === "coven" &&
      privateState.voteAbility.ability.available &&
      !privateState.voteAbility.ability.submitted
  );
}

export function voteRailTitle(publicState: PublicEnvelope): string {
  if (publicState.phase === "night") return "SANCTUM — NIGHT";
  if (publicState.day.subphase === "hag_cast") return "VILLAGE HAG";
  if (publicState.day.subphase === "vote") return "VOTE THE WITCH!";
  return "CIRCLE";
}

export function seatLabel(publicState: PublicEnvelope, seatIndex: number): string {
  const s = publicState.seats[seatIndex];
  const name = s?.displayName?.trim();
  if (name) return name;
  return `#${seatIndex}`;
}

export function voteStatusText(
  publicState: PublicEnvelope,
  privateState: PrivateEnvelope,
  abilityArmed: boolean
): string {
  const { circleVote, ability } = privateState.voteAbility;

  if (!privateState.alive) return "You cannot act.";
  if (isCovenKillVotingActive(publicState, privateState)) {
    return "Tap a portrait to mark your coven kill vote.";
  }
  if (abilityArmed && ability.available) {
    return `Ability armed — tap a portrait to use ${ability.label}.`;
  }
  if (privateState.day.voteBound) {
    return "You are bound — you cannot vote or use night powers until dawn.";
  }
  if (privateState.day.voteSilenced) {
    return "You are silenced — you may speak, but cannot vote today.";
  }
  if (circleVote.active && !circleVote.locked) {
    return publicState.phase === "day" && publicState.day.subphase === "vote"
      ? "Tap a portrait to cast your vote."
      : "Tap a portrait to vote.";
  }
  if (circleVote.active && circleVote.locked) {
    return circleVote.myTarget !== null
      ? `Your vote: ${seatLabel(publicState, circleVote.myTarget)}`
      : "Vote locked.";
  }
  if (ability.submitted && ability.myTarget !== null) {
    return `Your ${ability.label}: ${seatLabel(publicState, ability.myTarget)}`;
  }
  if (
    ability.showButton &&
    ability.available &&
    !abilityArmed &&
    !ability.exhausted &&
    !ability.submitted
  ) {
    return `Tap ${ability.label} (glowing) to arm — then tap a portrait${ability.canPass ? " or Pass" : ""}.`;
  }
  return "";
}

export function seatTileVariant(
  publicState: PublicEnvelope,
  privateState: PrivateEnvelope,
  seatIndex: number,
  abilityArmed: boolean
): { variant: SeatTileVariant; clickable: boolean } {
  const seat = publicState.seats.find((s) => s.seatIndex === seatIndex);
  const meIdx = privateState.seatIndex;
  const { circleVote, ability } = privateState.voteAbility;
  const covenKillPick = isCovenKillVotingActive(publicState, privateState);

  if (!seat?.alive || !seat.playerId) {
    return { variant: "empty", clickable: false };
  }
  if (seat.seatIndex === meIdx) {
    return { variant: "self", clickable: false };
  }
  if (ability.submitted && ability.myTarget === seat.seatIndex) {
    return { variant: "chosen", clickable: false };
  }
  if (circleVote.locked && circleVote.myTarget === seat.seatIndex) {
    return { variant: "chosen", clickable: false };
  }

  const canCircleVote =
    circleVote.active &&
    !circleVote.locked &&
    circleVote.legalTargets.includes(seat.seatIndex);
  const abilityTarget =
    ability.available &&
    ability.legalTargets.includes(seat.seatIndex) &&
    (abilityArmed || covenKillPick);

  if (canCircleVote) return { variant: "vote-target", clickable: true };
  if (abilityTarget) return { variant: "ability-target", clickable: true };
  if (covenKillPick && !seat.alive) return { variant: "empty", clickable: false };
  return { variant: "greyed", clickable: false };
}

export function dispatchAbilityTargetMessage(
  privateState: PrivateEnvelope,
  targetSeatIndex: number
): import("@witch-hunt/shared").ClientMessage | null {
  const submit = privateState.voteAbility.ability.submit;
  if (!submit) return null;
  if (submit.kind === "night_action") {
    return {
      type: "night_action",
      stepId: submit.stepId,
      action: { kind: "target", seatIndex: targetSeatIndex },
    };
  }
  if (submit.kind === "witch_hunter_vote") {
    return { type: "witch_hunter_vote", targetSeatIndex };
  }
  if (submit.kind === "hag_cast_out") {
    return { type: "hag_cast_out", targetSeatIndex };
  }
  return null;
}

export function dispatchAbilityPassMessage(
  privateState: PrivateEnvelope
): import("@witch-hunt/shared").ClientMessage | null {
  const ab = privateState.voteAbility.ability;
  if (!ab.canPass || !ab.submit) return null;
  if (ab.submit.kind === "night_action") {
    return {
      type: "night_action",
      stepId: ab.submit.stepId,
      action: { kind: "pass" },
    };
  }
  if (ab.submit.kind === "hag_cast_out") {
    return { type: "hag_cast_out", targetSeatIndex: null };
  }
  return null;
}