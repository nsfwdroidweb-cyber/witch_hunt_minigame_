import type { MatchPhase, PublicSeat } from "../match/types.js";
import type { PrivateEnvelope, PublicEnvelope } from "../protocol.js";
import type { WinResult } from "../win.js";
import {
  circleVoteChromeIdle,
  defaultAbilityChrome,
} from "./devvit-envelope-defaults.js";

/** Shape of Devvit `GET /api/match/state` (and realtime `match_state`). */
export type DevvitMatchStateSnapshot = {
  type: "match_state";
  postId: string;
  matchId: string | null;
  phase: MatchPhase | "lobby";
  seatsFilled: number;
  seatsMax: number;
  seats: PublicSeat[];
  engine?: {
    round: number;
    voteDayNumber: number;
    nightNumber: number;
    nightStepId: string | null;
    cantorLogTail: string[];
    phaseEndsAtMs: number | null;
    winner: WinResult | null;
    introDayActive: boolean;
    dayVoteOpen: boolean;
    lobby: PublicEnvelope["lobby"];
    day: PublicEnvelope["day"];
    night: PublicEnvelope["night"];
  };
};

/** Shape of Devvit `GET /api/match/private`. */
export type DevvitMatchPrivateSnapshot = {
  type: "match_private";
  postId: string;
  seatIndex: number | null;
  alive: boolean;
  roleId: PrivateEnvelope["roleId"];
  faction: PrivateEnvelope["faction"];
  teenId: PrivateEnvelope["teenId"];
  day: PrivateEnvelope["day"];
  night: PrivateEnvelope["night"];
  playerJournal: string[];
  voteAbility?: PrivateEnvelope["voteAbility"] | null;
  villageHag?: Partial<PrivateEnvelope["villageHag"]>;
  witchHunter?: Partial<PrivateEnvelope["witchHunter"]>;
  confessor?: Partial<PrivateEnvelope["confessor"]>;
};

const EMPTY_DAY: PublicEnvelope["day"] = {
  subphase: null,
  discussionEndsAtMs: null,
  voteEndsAtMs: null,
  votesSubmitted: 0,
  votesEligible: 0,
  lastVoteTally: null,
  witchHunterVoteOpen: false,
  hagCastOpen: false,
  hagCastEndsAtMs: null,
};

const EMPTY_NIGHT: PublicEnvelope["night"] = {
  covenKillActive: false,
  covenVotesSubmitted: 0,
  covenVotesEligible: 0,
  stepEndsAtMs: null,
};

export function devvitStateToPublicEnvelope(
  snap: DevvitMatchStateSnapshot
): PublicEnvelope {
  const matchId = snap.matchId ?? snap.postId;
  const eng = snap.engine;

  if (!eng) {
    return {
      type: "state_snapshot",
      matchId,
      phase: "lobby",
      round: 0,
      voteDayNumber: 0,
      nightNumber: 0,
      nightStepId: null,
      seats: snap.seats,
      cantorLog: [],
      winner: null,
      lobby: {
        fillCount: snap.seatsFilled,
        readyCount: snap.seats.filter((s) => s.ready).length,
        required: snap.seatsMax,
        semiOpenHint: "",
      },
      day: { ...EMPTY_DAY },
      night: { ...EMPTY_NIGHT },
    };
  }

  return {
    type: "state_snapshot",
    matchId,
    phase: snap.phase === "lobby" ? "lobby" : snap.phase,
    round: eng.round,
    voteDayNumber: eng.voteDayNumber,
    nightNumber: eng.nightNumber,
    nightStepId: eng.nightStepId,
    seats: snap.seats,
    cantorLog: [...eng.cantorLogTail],
    winner: eng.winner,
    lobby: eng.lobby,
    day: eng.day,
    night: eng.night,
  };
}

export function devvitPrivateToEnvelope(
  snap: DevvitMatchPrivateSnapshot
): PrivateEnvelope {
  const voteAbility = snap.voteAbility ?? {
    panelVisible: false,
    portraitsGreyed: false,
    circleVote: circleVoteChromeIdle(),
    ability: defaultAbilityChrome(),
  };

  const villageHagDefaults: PrivateEnvelope["villageHag"] = {
    canCastOut: false,
    castLocked: false,
    castConsumed: false,
    legalTargets: [],
    myCastTarget: null,
  };

  const witchHunterDefaults: PrivateEnvelope["witchHunter"] = {
    canTakeShot: false,
    shotUsed: false,
  };

  const confessorDefaults: PrivateEnvelope["confessor"] = {
    hintResult: null,
    revealedConfessor: null,
  };

  return {
    type: "private_state",
    seatIndex: snap.seatIndex,
    alive: snap.alive,
    roleId: snap.roleId,
    faction: snap.faction,
    teenId: snap.teenId,
    day: snap.day,
    night: snap.night,
    voteAbility,
    playerJournal: snap.playerJournal ?? [],
    villageHag: { ...villageHagDefaults, ...snap.villageHag },
    witchHunter: { ...witchHunterDefaults, ...snap.witchHunter },
    confessor: { ...confessorDefaults, ...snap.confessor },
  };
}