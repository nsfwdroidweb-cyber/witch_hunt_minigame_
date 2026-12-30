import type { MatchConfig, MatchEngineState } from "@witch-hunt/shared";
import { MatchEngine, type NightActionRecord } from "@witch-hunt/shared";

/** JSON-safe snapshot of engine state (Maps/Sets as arrays). */
export type SerializedMatchEngineState = Omit<
  MatchEngineState,
  | "pendingSeerResults"
  | "seerHintRotations"
  | "pendingMinisterNotes"
  | "pendingConfessorResults"
  | "confessorHintRotations"
  | "binderHintRotations"
  | "pendingConfessorReveals"
  | "playerJournal"
  | "dayVotes"
  | "dayVoteLocked"
  | "covenKillVoteLocked"
  | "nightActions"
> & {
  pendingSeerResults: [number, { targetSeatIndex: number; hint: string }][];
  seerHintRotations: [number, [string, number][]][];
  pendingMinisterNotes: [number, string][];
  pendingConfessorResults: [number, { targetSeatIndex: number; hint: string }][];
  confessorHintRotations: [number, [string, number][]][];
  binderHintRotations: [number, [string, number][]][];
  pendingConfessorReveals: [number, { confessorSeatIndex: number; teenId: string }][];
  playerJournal: [number, string[]][];
  dayVotes: [number, number | null][];
  dayVoteLocked: number[];
  covenKillVoteLocked: number[];
  nightActions: Omit<NightActionRecord, "covenVotes"> & {
    covenVotes: [number, number | null][];
  };
};

export type StoredEngineBlob = {
  v: 1;
  config: Partial<MatchConfig>;
  pausedPhaseRemainingMs: number | null;
  state: SerializedMatchEngineState;
};

function mapToEntries<K extends number, V>(m: Map<K, V>): [K, V][] {
  return [...m.entries()];
}

function entriesToMap<K extends number, V>(entries: [K, V][]): Map<K, V> {
  return new Map(entries);
}

function setToArray(s: Set<number>): number[] {
  return [...s];
}

function arrayToSet(arr: number[]): Set<number> {
  return new Set(arr);
}

function nestedMapToEntries(
  m: Map<number, Map<string, number>>
): [number, [string, number][]][] {
  return [...m.entries()].map(([k, inner]) => [k, [...inner.entries()]] as [number, [string, number][]]);
}

function nestedEntriesToMap(entries: [number, [string, number][]][]): Map<number, Map<string, number>> {
  return new Map(
    entries.map(([k, inner]) => [k, new Map(inner)] as [number, Map<string, number>])
  );
}

export function serializeEngineState(state: MatchEngineState): SerializedMatchEngineState {
  const { nightActions, ...rest } = state;
  return {
    ...rest,
    pendingSeerResults: mapToEntries(state.pendingSeerResults),
    seerHintRotations: nestedMapToEntries(
      state.seerHintRotations as Map<number, Map<string, number>>
    ),
    pendingMinisterNotes: mapToEntries(state.pendingMinisterNotes),
    pendingConfessorResults: mapToEntries(state.pendingConfessorResults),
    confessorHintRotations: nestedMapToEntries(
      state.confessorHintRotations as Map<number, Map<string, number>>
    ),
    binderHintRotations: nestedMapToEntries(
      state.binderHintRotations as Map<number, Map<string, number>>
    ),
    pendingConfessorReveals: mapToEntries(state.pendingConfessorReveals),
    playerJournal: mapToEntries(state.playerJournal),
    dayVotes: mapToEntries(state.dayVotes),
    dayVoteLocked: setToArray(state.dayVoteLocked),
    covenKillVoteLocked: setToArray(state.covenKillVoteLocked),
    nightActions: {
      herbalistTarget: nightActions.herbalistTarget,
      herbalistPassed: nightActions.herbalistPassed,
      seerTarget: nightActions.seerTarget,
      seerPassed: nightActions.seerPassed,
      confessorTarget: nightActions.confessorTarget,
      confessorPassed: nightActions.confessorPassed,
      madProphetTarget: nightActions.madProphetTarget,
      madProphetPassed: nightActions.madProphetPassed,
      matriarchTarget: nightActions.matriarchTarget,
      matriarchPassed: nightActions.matriarchPassed,
      binderTarget: nightActions.binderTarget,
      binderPassed: nightActions.binderPassed,
      ministerTarget: nightActions.ministerTarget,
      covenVotes: mapToEntries(nightActions.covenVotes),
    },
  };
}

export function deserializeEngineState(raw: SerializedMatchEngineState): MatchEngineState {
  const na = raw.nightActions;
  return {
    ...raw,
    pendingSeerResults: entriesToMap(raw.pendingSeerResults),
    seerHintRotations: nestedEntriesToMap(raw.seerHintRotations),
    pendingMinisterNotes: entriesToMap(raw.pendingMinisterNotes),
    pendingConfessorResults: entriesToMap(raw.pendingConfessorResults),
    confessorHintRotations: nestedEntriesToMap(raw.confessorHintRotations),
    binderHintRotations: nestedEntriesToMap(raw.binderHintRotations),
    pendingConfessorReveals: entriesToMap(raw.pendingConfessorReveals),
    playerJournal: entriesToMap(raw.playerJournal),
    dayVotes: entriesToMap(raw.dayVotes),
    dayVoteLocked: arrayToSet(raw.dayVoteLocked),
    covenKillVoteLocked: arrayToSet(raw.covenKillVoteLocked),
    nightActions: {
      herbalistTarget: na.herbalistTarget,
      herbalistPassed: na.herbalistPassed,
      seerTarget: na.seerTarget,
      seerPassed: na.seerPassed,
      confessorTarget: na.confessorTarget,
      confessorPassed: na.confessorPassed,
      madProphetTarget: na.madProphetTarget,
      madProphetPassed: na.madProphetPassed,
      matriarchTarget: na.matriarchTarget,
      matriarchPassed: na.matriarchPassed,
      binderTarget: na.binderTarget,
      binderPassed: na.binderPassed,
      ministerTarget: na.ministerTarget,
      covenVotes: entriesToMap(na.covenVotes),
    },
  };
}

type EngineWithPause = MatchEngine & { pausedPhaseRemainingMs: number | null };

export function engineToStoredBlob(engine: MatchEngine): StoredEngineBlob {
  const pause = (engine as EngineWithPause).pausedPhaseRemainingMs ?? null;
  return {
    v: 1,
    config: { ...engine.config },
    pausedPhaseRemainingMs: pause,
    state: serializeEngineState(engine.state),
  };
}

export function storedBlobToEngine(blob: StoredEngineBlob): MatchEngine {
  const engine = new MatchEngine(blob.state.matchId, blob.config);
  Object.assign(engine.state, deserializeEngineState(blob.state));
  (engine as EngineWithPause).pausedPhaseRemainingMs = blob.pausedPhaseRemainingMs;
  return engine;
}