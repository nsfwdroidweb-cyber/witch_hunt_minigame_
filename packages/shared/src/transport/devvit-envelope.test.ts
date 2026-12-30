import { describe, expect, it } from "vitest";
import {
  devvitPrivateToEnvelope,
  devvitStateToPublicEnvelope,
  type DevvitMatchPrivateSnapshot,
  type DevvitMatchStateSnapshot,
} from "./devvit-envelope.js";

describe("devvit envelope mapping", () => {
  it("maps pre-engine lobby to public envelope", () => {
    const snap: DevvitMatchStateSnapshot = {
      type: "match_state",
      postId: "t3_abc",
      matchId: null,
      phase: "lobby",
      seatsFilled: 2,
      seatsMax: 8,
      seats: [
        {
          seatIndex: 0,
          playerId: "u1",
          displayName: "Ada",
          teenId: null,
          alive: false,
          castOutBeyondThreshold: false,
          revealedRoleId: null,
          ready: true,
        },
      ],
    };
    const pub = devvitStateToPublicEnvelope(snap);
    expect(pub.type).toBe("state_snapshot");
    expect(pub.matchId).toBe("t3_abc");
    expect(pub.phase).toBe("lobby");
    expect(pub.lobby.fillCount).toBe(2);
    expect(pub.lobby.readyCount).toBe(1);
    expect(pub.cantorLog).toEqual([]);
  });

  it("maps engine block with cantor tail", () => {
    const snap: DevvitMatchStateSnapshot = {
      type: "match_state",
      postId: "t3_abc",
      matchId: "t3_abc",
      phase: "day",
      seatsFilled: 8,
      seatsMax: 8,
      seats: [],
      engine: {
        round: 1,
        voteDayNumber: 1,
        nightNumber: 0,
        nightStepId: null,
        cantorLogTail: ["Dawn breaks.", "Speak your conscience."],
        phaseEndsAtMs: 1_700_000_000_000,
        winner: null,
        introDayActive: true,
        dayVoteOpen: false,
        lobby: {
          fillCount: 8,
          readyCount: 8,
          required: 8,
          semiOpenHint: "hint",
        },
        day: {
          subphase: "discussion",
          discussionEndsAtMs: 1_700_000_000_000,
          voteEndsAtMs: null,
          votesSubmitted: 0,
          votesEligible: 8,
          lastVoteTally: null,
          witchHunterVoteOpen: false,
          hagCastOpen: false,
          hagCastEndsAtMs: null,
        },
        night: {
          covenKillActive: false,
          covenVotesSubmitted: 0,
          covenVotesEligible: 0,
          stepEndsAtMs: null,
        },
      },
    };
    const pub = devvitStateToPublicEnvelope(snap);
    expect(pub.phase).toBe("day");
    expect(pub.cantorLog).toEqual(["Dawn breaks.", "Speak your conscience."]);
    expect(pub.day.subphase).toBe("discussion");
  });

  it("fills private defaults for sparse Devvit API", () => {
    const snap: DevvitMatchPrivateSnapshot = {
      type: "match_private",
      postId: "t3_abc",
      seatIndex: 2,
      alive: true,
      roleId: "seer",
      faction: "pilgrim",
      teenId: "T03",
      day: {
        voteLocked: false,
        myVoteTarget: null,
        voteSilenced: false,
        voteBound: false,
      },
      night: {
        stepId: null,
        legalTargets: [],
        canPass: false,
        covenAllySeatIndices: [],
        seerResult: null,
        ministerNote: null,
        covenKillVoteLocked: false,
        myCovenKillTarget: null,
      },
      playerJournal: ["You are the Seer."],
    };
    const priv = devvitPrivateToEnvelope(snap);
    expect(priv.type).toBe("private_state");
    expect(priv.witchHunter.shotUsed).toBe(false);
    expect(priv.villageHag.legalTargets).toEqual([]);
    expect(priv.playerJournal).toEqual(["You are the Seer."]);
  });
});