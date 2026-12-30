#!/usr/bin/env npx tsx
/**
 * Soak: play full matches back-to-back (new lobby each time) + one mid-game leave.
 * Requires live server: WITCH_HUNT_API=http://127.0.0.1:8787
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  runEightBotMatch,
  type WsEightBotReport,
} from "./ws-eight-bot-run.js";

const ITERATIONS = Math.max(1, parseInt(process.env.SOAK_ITERATIONS ?? "10", 10));
const OUT_PATH =
  process.argv[2] ?? "/opt/cursor/artifacts/multi-match-soak-report.json";

export type MultiMatchSoakReport = {
  ok: boolean;
  iterations: number;
  passed: number;
  failed: number;
  runs: Array<
    WsEightBotReport & {
      iteration: number;
      midGameLeave: boolean;
    }
  >;
  summary: string[];
};

async function main(): Promise<MultiMatchSoakReport> {
  const runs: MultiMatchSoakReport["runs"] = [];
  const summary: string[] = [];
  let passed = 0;
  let failed = 0;

  for (let i = 0; i < ITERATIONS; i++) {
    const midGameLeave = i === 2;
    summary.push(`--- Iteration ${i + 1}/${ITERATIONS} ---`);
    const report = await runEightBotMatch({
      midGameLeavePlayerId: midGameLeave ? "bot-3" : undefined,
      testModeratedChat: i === 0,
      timeoutMs: 4 * 60 * 1000,
    });
    runs.push({ ...report, iteration: i + 1, midGameLeave });
    if (report.ok) {
      passed += 1;
      summary.push(`OK: winner=${report.winner ?? "—"} rounds=${report.roundsPlayed}`);
    } else {
      failed += 1;
      summary.push(
        `FAIL: ${report.errors.slice(0, 3).join("; ") || report.finalPhase}`
      );
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  const result: MultiMatchSoakReport = {
    ok: failed === 0,
    iterations: ITERATIONS,
    passed,
    failed,
    runs,
    summary,
  };

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(result, null, 2));
  return result;
}

main()
  .then((report) => {
    console.log("=== Multi-match soak ===");
    console.log(`iterations: ${report.iterations}, passed: ${report.passed}, failed: ${report.failed}`);
    for (const line of report.summary) console.log(line);
    console.log(`report: ${OUT_PATH}`);
    process.exit(report.ok ? 0 : 1);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });