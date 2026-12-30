import {
  NIGHT_ORDER_TEMPLATE,
  type NightStep,
  type RoleId,
} from "../constants.js";

export function buildNightStepsForDeck(
  rolesInDeck: Set<RoleId>,
  _round: number
): NightStep[] {
  const steps: NightStep[] = [];
  for (const step of NIGHT_ORDER_TEMPLATE) {
    if (step.kind === "coven_kill" && rolesInDeck.has("witch")) {
      steps.push({ kind: "coven_kill" });
    }
  }
  return steps;
}

/** Stable night action id for client/server (not tied to step queue index). */
export function nightActionStepId(round: number, key: string): string {
  return `r${round}-night-${key}`;
}

export function parseNightActionStepId(
  stepId: string
): { round: number; key: string } | null {
  const m = /^r(\d+)-night-(.+)$/.exec(stepId);
  if (!m) return null;
  return { round: Number(m[1]), key: m[2]! };
}

export function stepId(round: number, index: number, step: NightStep): string {
  const label =
    step.kind === "role_wake"
      ? step.roleId
      : step.kind;
  return `r${round}-s${index}-${label}`;
}