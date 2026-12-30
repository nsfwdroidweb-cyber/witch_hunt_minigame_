import type { ClientMessage } from "@witch-hunt/shared";
import { MatchEngine, dayVoteProgress } from "@witch-hunt/shared";

export type EngineMessageResult =
  | { ok: true; privateRefresh?: boolean }
  | { ok: false; code: string; message: string };

const DEDICATED_ROUTE: EngineMessageResult = {
  ok: false,
  code: "invalid_route",
  message: "Use the dedicated API for this action",
};

function tryAutoAdvanceNightStep(engine: MatchEngine): void {
  if (engine.state.phase !== "night") return;
  const { submitted, eligible } = engine.covenKillVoteProgress();
  if (eligible > 0 && submitted >= eligible) {
    engine.endNight();
  }
}

export function applyClientMessageOnEngine(
  engine: MatchEngine,
  userId: string,
  msg: ClientMessage
): EngineMessageResult {
  switch (msg.type) {
    case "join":
    case "ready":
    case "leave_match":
    case "chat":
    case "profile_update":
      return DEDICATED_ROUTE;
    case "night_action": {
      const err = engine.submitNightAction(userId, msg.stepId, msg.action);
      if (err) return { ok: false, code: err, message: err };
      tryAutoAdvanceNightStep(engine);
      return { ok: true };
    }
    case "day_vote": {
      const err = engine.submitDayVote(userId, msg.targetSeatIndex);
      if (err) return { ok: false, code: err, message: err };
      const st = engine.state;
      const { submitted, eligible } = dayVoteProgress(st.seats, st.dayVoteLocked);
      if (
        st.phase === "day" &&
        st.dayVoteOpen &&
        eligible > 0 &&
        submitted >= eligible
      ) {
        st.phaseEndsAtMs = Date.now();
      }
      return { ok: true };
    }
    case "witch_hunter_vote": {
      const err = engine.submitWitchHunterVote(userId, msg.targetSeatIndex);
      if (err) return { ok: false, code: err, message: err };
      return { ok: true };
    }
    case "hag_cast_out": {
      const err = engine.submitHagCastOut(userId, msg.targetSeatIndex);
      if (err) return { ok: false, code: err, message: err };
      return { ok: true };
    }
    case "ability_arm": {
      const err = engine.logAbilityArm(userId);
      if (err) return { ok: false, code: err, message: err };
      return { ok: true, privateRefresh: true };
    }
    default:
      return { ok: false, code: "unknown", message: "Unknown message type" };
  }
}