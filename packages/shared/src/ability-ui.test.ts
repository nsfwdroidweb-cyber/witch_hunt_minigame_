import { describe, expect, it } from "vitest";
import { buildVoteAbilityPanelState } from "./ability-ui.js";
import { emptyNightActions } from "./match/night.js";
import type { InternalSeat } from "./match/types.js";

function seat(i: number, roleId: InternalSeat["roleId"]): InternalSeat {
  return {
    seatIndex: i,
    playerId: `p${i}`,
    displayName: `P${i}`,
    teenId: "T01",
    roleId,
    alive: true,
    ready: true,
    revealedRoleId: null,
    castOutImmune: false,
    voteSilenced: false,
    voteBound: false,
  };
}

function baseEng(
  seats: InternalSeat[],
  overrides: Partial<Parameters<typeof buildVoteAbilityPanelState>[0]> = {}
) {
  return {
    phase: "night" as const,
    round: 1,
    seats,
    introDayActive: false,
    dayVoteOpen: false,
    hagCastOpen: false,
    hagCastConsumed: false,
    herbalistSalveUsed: false,
    ministerAccusationUsed: false,
    seerInvestigationUsed: false,
    confessorInvestigationUsed: false,
    binderCuffsUsed: false,
    nightNumber: 1,
    hagCastTarget: undefined,
    voteDayNumber: 2,
    witchHunterVoteUsed: false,
    dayVoteLocked: new Set<number>(),
    dayVotes: new Map(),
    nightActions: emptyNightActions(),
    covenKillVoteLocked: new Set<number>(),
    ...overrides,
  };
}

describe("buildVoteAbilityPanelState", () => {
  it("shows witch coven kill ability at night", () => {
    const seats = Array.from({ length: 8 }, (_, i) =>
      seat(i, i < 2 ? "witch" : "wayfarer")
    );
    const panel = buildVoteAbilityPanelState(
      baseEng(seats),
      0,
      "witch",
      true,
      false,
      null
    );
    expect(panel.panelVisible).toBe(true);
    expect(panel.ability.showButton).toBe(true);
    expect(panel.ability.available).toBe(true);
    expect(panel.covenKillWindowOpen).toBe(true);
  });

  it("hides vote rail for wayfarer at night", () => {
    const seats = [seat(0, "wayfarer"), seat(1, "witch")];
    const panel = buildVoteAbilityPanelState(
      baseEng(seats),
      0,
      "wayfarer",
      true,
      false,
      null
    );
    expect(panel.panelVisible).toBe(false);
    expect(panel.ability.showButton).toBe(false);
  });

  it("shows minister accuse only until used once", () => {
    const seats = [seat(0, "constable"), seat(1, "witch"), seat(2, "wayfarer")];
    const available = buildVoteAbilityPanelState(
      baseEng(seats),
      0,
      "constable",
      true,
      false,
      null
    );
    expect(available.panelVisible).toBe(true);
    expect(available.ability.label).toBe("Accuse");

    const spent = buildVoteAbilityPanelState(
      baseEng(seats, { ministerAccusationUsed: true }),
      0,
      "constable",
      true,
      false,
      null
    );
    expect(spent.panelVisible).toBe(false);
  });

  it("shows day circle vote for minister on vote day", () => {
    const seats = Array.from({ length: 8 }, (_, i) =>
      seat(i, i === 0 ? "constable" : "wayfarer")
    );
    const panel = buildVoteAbilityPanelState(
      baseEng(seats, {
        phase: "day",
        dayVoteOpen: true,
        introDayActive: false,
        voteDayNumber: 2,
      }),
      0,
      "constable",
      true,
      false,
      null
    );
    expect(panel.panelVisible).toBe(true);
    expect(panel.circleVote.active).toBe(true);
    expect(panel.circleVote.locked).toBe(false);
    expect(panel.circleVote.legalTargets.length).toBeGreaterThan(0);
  });

  it("shows seer scry only until investigation used", () => {
    const seats = [seat(0, "seer"), seat(1, "witch")];
    const available = buildVoteAbilityPanelState(
      baseEng(seats),
      0,
      "seer",
      true,
      false,
      null
    );
    expect(available.panelVisible).toBe(true);
    expect(available.ability.canPass).toBe(true);

    const spent = buildVoteAbilityPanelState(
      baseEng(seats, { seerInvestigationUsed: true }),
      0,
      "seer",
      true,
      false,
      null
    );
    expect(spent.panelVisible).toBe(false);
  });
});