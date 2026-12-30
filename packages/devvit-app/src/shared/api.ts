/** Client ↔ Devvit server JSON contracts (Reddit shell). */

import type {
  AbilityChromeState,
  ChatLineMessage,
  CircleVoteChromeState,
  ClientMessage,
  MatchPhase,
  PublicSeat,
  RoleId,
  TeenId,
  WinResult,
  Faction,
} from "@witch-hunt/shared";

export type InitResponse = {
  type: "init";
  postId: string;
  subredditName: string | null;
  userId: string | null;
  displayName: string;
  lobbyStatus: "waiting" | "open";
  seatsFilled: number;
  seatsMax: number;
  /** Reddit iframe can proxy droplet universal chat over Devvit server fetch. */
  globalChatAvailable: boolean;
};

export type GlobalChatHistoryResponse = {
  type: "global_chat_history";
  lines: ChatLineMessage[];
};

export type GlobalChatRequest = { text: string; displayName: string };

export type GlobalChatResponse =
  | { type: "global_chat"; ok: true; line: ChatLineMessage }
  | { type: "global_chat"; ok: false; code: string; message: string };

export type JoinLobbyResponse = {
  type: "join_lobby";
  postId: string;
  displayName: string;
  seatsFilled: number;
  seatsMax: number;
};

export type SeatPublic = {
  seatIndex: number;
  displayName: string | null;
};

export type MatchDayPublic = {
  subphase: "discussion" | "vote" | "hag_cast" | null;
  discussionEndsAtMs: number | null;
  voteEndsAtMs: number | null;
  votesSubmitted: number;
  votesEligible: number;
  lastVoteTally: Record<number, number> | null;
  witchHunterVoteOpen: boolean;
  hagCastOpen: boolean;
  hagCastEndsAtMs: number | null;
};

export type MatchNightPublic = {
  covenKillActive: boolean;
  covenVotesSubmitted: number;
  covenVotesEligible: number;
  stepEndsAtMs: number | null;
};

export type MatchLobbyPublic = {
  fillCount: number;
  readyCount: number;
  required: number;
  semiOpenHint: string;
};

export type MatchStateResponse = {
  type: "match_state";
  postId: string;
  /** Authoritative match id when engine exists (equals postId). */
  matchId: string | null;
  phase: MatchPhase | "lobby";
  seatsFilled: number;
  seatsMax: number;
  seats: PublicSeat[];
  updatedAtMs: number;
  /** Present once MatchEngine is sealed for this post. */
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
    lobby: MatchLobbyPublic;
    day: MatchDayPublic;
    night: MatchNightPublic;
  };
};

export type MatchReadyResponse = {
  type: "match_ready";
  ok: boolean;
};

export type MatchPrivateResponse = {
  type: "match_private";
  postId: string;
  seatIndex: number | null;
  alive: boolean;
  roleId: RoleId | null;
  faction: Faction | null;
  teenId: TeenId | null;
  day: {
    voteLocked: boolean;
    myVoteTarget: number | null;
    voteSilenced: boolean;
    voteBound: boolean;
  };
  night: {
    stepId: string | null;
    legalTargets: number[];
    canPass: boolean;
    covenAllySeatIndices: number[];
    seerResult: { targetSeatIndex: number; hint: string } | null;
    ministerNote: string | null;
    covenKillVoteLocked: boolean;
    myCovenKillTarget: number | null;
  };
  witchHunter: {
    canTakeShot: boolean;
    shotUsed: boolean;
  };
  villageHag: {
    canCastOut: boolean;
    castLocked: boolean;
    castConsumed: boolean;
    legalTargets: number[];
    myCastTarget: number | null;
  };
  voteAbility: {
    panelVisible: boolean;
    portraitsGreyed: boolean;
    circleVote: CircleVoteChromeState;
    ability: AbilityChromeState;
  } | null;
  playerJournal: string[];
  confessor: {
    hintResult: { targetSeatIndex: number; hint: string } | null;
    revealedConfessor: { confessorSeatIndex: number; teenId: TeenId } | null;
  };
};

export type MatchActionResponse = {
  type: "match_action";
  ok: boolean;
  code?: string;
  message?: string;
  /** Present when the action only updates private chrome (e.g. ability_arm). */
  private?: MatchPrivateResponse;
};

export type MatchActionRequest = {
  message: ClientMessage;
};

export type MatchChatRequest = {
  text: string;
};

export type MatchChatResponse = {
  type: "match_chat";
  ok: boolean;
  line?: ChatLineMessage;
  code?: string;
  message?: string;
};

export type MatchChatHistoryResponse = {
  type: "match_chat_history";
  lines: ChatLineMessage[];
};

export type MatchLeaveResponse = {
  type: "match_leave";
  ok: boolean;
};

export type MatchPresenceResponse = {
  type: "match_presence";
  ok: boolean;
};

export type MatchProfileRequest = {
  displayName: string;
};

export type MatchProfileResponse = {
  type: "match_profile";
  ok: boolean;
  displayName?: string;
  code?: string;
  message?: string;
};

export type ApiError = {
  status: "error";
  message: string;
  code?: string;
};