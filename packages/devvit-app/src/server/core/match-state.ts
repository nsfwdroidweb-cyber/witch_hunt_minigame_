import type { PublicSeat } from "@witch-hunt/shared";
import type { MatchStateResponse } from "../../shared/api.js";
import {
  buildDayPublic,
  buildLobbyMeta,
  buildNightPublic,
  cantorLogTail,
  getEngineWithTimerAdvance,
  migrateLobbyToEngine,
} from "./match-authority.js";
import { readLobbyOccupants, readLobbySeats, readLobbySnapshot } from "./lobby-store.js";

function lobbySeatsAsPublic(
  seats: Awaited<ReturnType<typeof readLobbySeats>>,
  occupants: Awaited<ReturnType<typeof readLobbyOccupants>>
): PublicSeat[] {
  const bySeat = new Map(occupants.map((o) => [o.seatIndex, o]));
  return seats.map((s) => {
    const occ = bySeat.get(s.seatIndex);
    return {
      seatIndex: s.seatIndex,
      playerId: occ?.userId ?? null,
      displayName: s.displayName,
      teenId: null,
      alive: false,
      castOutBeyondThreshold: false,
      revealedRoleId: null,
      ready: false,
    };
  });
}

export async function buildMatchStateResponse(postId: string): Promise<MatchStateResponse> {
  let engine = await getEngineWithTimerAdvance(postId, { broadcastOnTick: true });
  if (!engine) {
    const snapshot = await readLobbySnapshot(postId);
    if (snapshot.seatsFilled >= snapshot.seatsMax) {
      engine = await migrateLobbyToEngine(postId);
    }
  }

  const snapshot = await readLobbySnapshot(postId);
  const updatedAtMs = Date.now();

  if (engine) {
    const st = engine.state;
    return {
      type: "match_state",
      postId,
      matchId: st.matchId,
      phase: st.phase,
      seatsFilled: st.seats.filter((s) => s.playerId !== null).length,
      seatsMax: st.seats.length,
      seats: engine.toPublicSeats(),
      updatedAtMs,
      engine: {
        round: st.round,
        voteDayNumber: st.voteDayNumber,
        nightNumber: st.nightNumber,
        nightStepId: engine.currentNightStep()?.id ?? null,
        cantorLogTail: cantorLogTail(engine),
        phaseEndsAtMs: st.phaseEndsAtMs,
        winner: st.winner,
        introDayActive: st.introDayActive,
        dayVoteOpen: st.dayVoteOpen,
        lobby: buildLobbyMeta(engine),
        day: buildDayPublic(engine),
        night: buildNightPublic(engine),
      },
    };
  }

  const [seats, occupants] = await Promise.all([
    readLobbySeats(postId),
    readLobbyOccupants(postId),
  ]);

  return {
    type: "match_state",
    postId,
    matchId: null,
    phase: "lobby",
    seatsFilled: snapshot.seatsFilled,
    seatsMax: snapshot.seatsMax,
    seats: lobbySeatsAsPublic(seats, occupants),
    updatedAtMs,
  };
}

/** Load engine only — used when saving after timer advance during broadcast. */
export async function refreshEngineTimersIfPresent(postId: string): Promise<void> {
  await getEngineWithTimerAdvance(postId);
}