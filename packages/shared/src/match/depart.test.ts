import { describe, expect, it } from "vitest";
import { LOBBY_SIZE, type RoleId } from "../constants.js";
import { factionOf } from "../win.js";
import { V3_BAD_SPECIALTY_POOL } from "./deal.js";
import { MatchEngine } from "./engine.js";

function seqRand(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length] ?? 0.42;
}

function fillV3Match(engine: MatchEngine, rng?: () => number): void {
  for (let i = 0; i < LOBBY_SIZE; i++) {
    engine.join(`p${i}`, `P${i}`);
  }
  if (engine.state.phase === "lobby") {
    engine.forceDeal(rng);
  }
  expect(engine.config.deckVersion).toBe("v3");
}

/** Pin a v3-shaped table after deal (witch×2 + one coven adept + pilgrims). */
function pinV3DepartRoster(
  engine: MatchEngine,
  covenAdept: (typeof V3_BAD_SPECIALTY_POOL)[number] = "matriarch"
): void {
  const layout: RoleId[] = [
    "witch",
    "witch",
    covenAdept,
    "constable",
    "village_hag",
    "seer",
    "wayfarer",
    "doubter",
  ];
  engine.state.seats.forEach((s, i) => {
    s.roleId = layout[i]!;
    s.alive = true;
  });
}

describe("playerDeparted", () => {
  it("vacates lobby seat on disconnect", () => {
    const engine = new MatchEngine("m1");
    engine.join("p1", "One");
    engine.join("p2", "Two");
    expect(engine.playerDeparted("p1")).toBe(true);
    expect(engine.state.seats[0].playerId).toBe(null);
    expect(engine.state.seats.filter((s) => s.playerId).length).toBe(1);
  });

  it("v3 deal includes witch×2 and one coven +1 (adept or False Witness)", () => {
    const engine = new MatchEngine("m-v3-deal", {
      instantTimers: true,
      deckVersion: "v3",
    });
    fillV3Match(engine, seqRand([0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88]));
    const roles = engine.state.seats.map((s) => s.roleId);
    expect(roles.filter((r) => r === "witch").length).toBe(2);
    const plusOne =
      roles.filter((r) => r && V3_BAD_SPECIALTY_POOL.includes(r)).length +
      roles.filter((r) => r === "false_witness").length;
    expect(plusOne).toBe(1);
  });

  it("v3: both witches leaving does not pilgrim-win while coven adept remains", () => {
    const engine = new MatchEngine("m-v3-witches", {
      instantTimers: true,
      deckVersion: "v3",
    });
    fillV3Match(engine);
    pinV3DepartRoster(engine);

    const witches = engine.state.seats.filter((s) => s.roleId === "witch");
    const adept = engine.state.seats.find(
      (s) => s.roleId && V3_BAD_SPECIALTY_POOL.includes(s.roleId)
    );
    expect(witches.length).toBe(2);
    expect(adept?.alive).toBe(true);

    engine.playerDeparted(witches[0]!.playerId!);
    expect(engine.state.phase).not.toBe("ended");

    engine.playerDeparted(witches[1]!.playerId!);
    expect(engine.state.phase).not.toBe("ended");
    expect(
      engine.state.seats.some(
        (s) => s.alive && s.roleId && factionOf(s.roleId) === "coven"
      )
    ).toBe(true);
  });

  it("v3: pilgrim wins once every coven seat has left", () => {
    const engine = new MatchEngine("m-v3-all-coven", {
      instantTimers: true,
      deckVersion: "v3",
    });
    fillV3Match(engine);
    pinV3DepartRoster(engine);

    const covenSeats = engine.state.seats.filter(
      (s) => s.roleId && factionOf(s.roleId) === "coven" && s.playerId
    );
    expect(covenSeats.length).toBe(3);

    for (let i = 0; i < covenSeats.length - 1; i++) {
      engine.playerDeparted(covenSeats[i]!.playerId!);
      expect(engine.state.phase).not.toBe("ended");
    }
    engine.playerDeparted(covenSeats[2]!.playerId!);
    expect(engine.state.phase).toBe("ended");
    expect(engine.state.winner?.winner).toBe("pilgrim");
  });
});