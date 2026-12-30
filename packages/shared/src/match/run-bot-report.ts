#!/usr/bin/env npx tsx
import { writeFileSync } from "node:fs";
import { runBotFullGame } from "./bot-full-game.js";

const report = runBotFullGame({
  matchId: "agent-bot-run",
  maxSteps: 120,
});

const outPath = process.argv[2] ?? "/opt/cursor/artifacts/bot-full-game-report.json";
writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log("=== Witch Hunt bot full game ===");
console.log(`ok: ${report.ok}`);
console.log(`winner: ${report.winner ?? "—"}`);
console.log(`steps: ${report.steps}, rounds: ${report.roundsPlayed}, phase: ${report.finalPhase}`);
console.log(`errors (${report.errors.length}):`, report.errors.join("; ") || "none");
console.log("\nMechanics:");
for (const line of report.mechanics) console.log(`  · ${line}`);
console.log(`\nFull report: ${outPath}`);
process.exit(report.ok ? 0 : 1);