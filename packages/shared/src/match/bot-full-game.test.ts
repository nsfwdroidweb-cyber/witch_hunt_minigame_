import { describe, expect, it } from "vitest";
import { runBotFullGame } from "./bot-full-game.js";

function seqRand(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length] ?? 0.42;
}

describe("bot full game simulation", () => {
  it("runs deal through win with 8 bots without errors", () => {
    const report = runBotFullGame({
      matchId: "bot-test-1",
      rng: seqRand([
        0.2, 0.7, 0.5, 0.9, 0.3, 0.6, 0.4, 0.8, 0.55, 0.15, 0.95, 0.25, 0.65, 0.45,
      ]),
      maxSteps: 500,
    });

    if (report.errors.length) {
      console.log(JSON.stringify(report, null, 2));
    }

    expect(report.errors, report.errors.join("; ")).toEqual([]);
    expect(report.finalPhase).toBe("ended");
    expect(report.winner).toMatch(/^(pilgrim|coven)$/);
    expect(report.cantorLog).toContain("VOTE THE WITCH!");
    expect(report.rolesByPlayer["agent-sky"]?.roleId).toBeTruthy();
  });
});