import type { RoleId } from "./constants.js";
import { factionOf } from "./win.js";

/** Hints are misleading or unreadable for these roles. */
export const SEER_GARBLED_ROLE_IDS = new Set<RoleId>(["herbalist", "witch"]);

const GARBLED_HINT_CYCLES: Record<"herbalist" | "witch", readonly [string, string, string]> = {
  herbalist: [
    "░▒▓█▓▒░ … vials hum sideways … ░▒▓",
    "⌇⌇ the salves spell nothing you can read ⌇⌇",
    "¤¤¤ sister-of-??? ¤¤¤",
  ],
  witch: [
    "✦✧✦ cauldron static ✦✧✦ not even the moon knows ✦✧✦",
    "⟨⟨⟨ forbidden syllables ⟨⟨⟨",
    "▓▒░ … green fire eats the name … ░▒▓",
  ],
};

/** Three rotating hints per role (readable roles only). */
const ROLE_HINT_CYCLES: Partial<Record<RoleId, readonly [string, string, string]>> = {
  wayfarer: [
    "Dust on their boots — a pilgrim road, nothing sharper.",
    "They watch the fire like everyone else.",
    "No omen clings to them; ordinary conscience.",
  ],
  doubter: [
    "They flinch when the Cantor speaks — still, only road dust.",
    "A skeptic's glare, not a hex.",
    "They swear this is only a story. Believe the swear, not the storm.",
  ],
  constable: [
    "Iron prayer on their breath — law, not craft.",
    "An iron keepsake at their throat — law, not craft.",
    "A badge's weight; justice walks with them.",
  ],
  seer: [
    "Eyes that have already looked elsewhere.",
    "Crystal-breath; another mirror in the circle.",
    "Vision washes over them — reader, not read.",
  ],
  witchfinder: [
    "Relentless stare — hunter, not hunted.",
    "Relic iron; one shot in the dark.",
    "Their vote will ride alone when the second sun rises.",
  ],
  elder: [
    "Scales in their sleeves; judgment counts double.",
    "Gray patience; the vote bends toward them.",
    "An old road knows which way guilt runs.",
  ],
  binder: [
    "Manacles click in their shadow.",
    "Ink on their cuffs — chains, not cauldrons.",
    "They measure chains, not cauldrons.",
  ],
  confessor: [
    "Gold-quiet aura; truth asked, not taken.",
    "They lean close — and show their own face.",
    "Confession door ajar; secrets trade both ways.",
  ],
  matriarch: [
    "A veil speaks before they do — silence rides their blessing.",
    "Regal patience with thorns beneath; your voice would kneel.",
    "The ring stills when their glance lands — mother of quiet.",
  ],
  false_witness: [
    "Coven-shaped dreams that aren't quite yours.",
    "A pilgrim mask with wax at the edges.",
    "They almost smell like the cauldron.",
  ],
  mad_prophet: [
    "Prophecy with teeth — not the choir you expect.",
    "Jagged halo; slaughter without consensus.",
    "They answer to a different thunder; the knife moves alone.",
  ],
};

/** Per-seer seat: how many times they have consulted hints for each role bucket (cycles 0..2). */
export type SeerHintRotation = Map<RoleId, number>;

const GENERIC_GARBLED_HINTS: readonly [string, string, string] = [
  "░▒▓█▓▒░ the vision refuses a name ░▒▓",
  "⌇⌇⌇ static where truth should be ⌇⌇⌇",
  "∿∿∿ wrong-side omen ∿∿∿",
];

/** Pilgrim investigators: non-pilgrim targets garble. */
export function shouldGarbleInvestigationTarget(
  investigatorRoleId: RoleId,
  targetRoleId: RoleId
): boolean {
  const targetFaction = factionOf(targetRoleId);
  if (
    investigatorRoleId === "seer" ||
    investigatorRoleId === "confessor" ||
    investigatorRoleId === "binder"
  ) {
    return targetFaction !== "pilgrim";
  }
  return SEER_GARBLED_ROLE_IDS.has(targetRoleId);
}

export function nextInvestigationHint(
  investigatorRoleId: RoleId,
  targetRoleId: RoleId,
  rotation: SeerHintRotation
): { hint: string; rotation: SeerHintRotation } {
  if (shouldGarbleInvestigationTarget(investigatorRoleId, targetRoleId)) {
    const cycleIndex = rotation.get(targetRoleId) ?? 0;
    const next = new Map(rotation);
    next.set(targetRoleId, (cycleIndex + 1) % 3);
    if (SEER_GARBLED_ROLE_IDS.has(targetRoleId)) {
      const key = targetRoleId as "herbalist" | "witch";
      return {
        hint: GARBLED_HINT_CYCLES[key][cycleIndex % 3]!,
        rotation: next,
      };
    }
    return {
      hint: GENERIC_GARBLED_HINTS[cycleIndex % 3]!,
      rotation: next,
    };
  }
  return nextSeerHint(targetRoleId, rotation);
}

export function nextSeerHint(
  targetRoleId: RoleId,
  rotation: SeerHintRotation
): { hint: string; rotation: SeerHintRotation } {
  const cycleIndex = rotation.get(targetRoleId) ?? 0;
  const next = new Map(rotation);
  next.set(targetRoleId, (cycleIndex + 1) % 3);

  if (SEER_GARBLED_ROLE_IDS.has(targetRoleId)) {
    const key = targetRoleId as "herbalist" | "witch";
    const line = GARBLED_HINT_CYCLES[key][cycleIndex % 3]!;
    return { hint: line, rotation: next };
  }

  const cycle = ROLE_HINT_CYCLES[targetRoleId];
  const hint =
    cycle?.[cycleIndex % 3] ??
    "The vision dissolves before a name forms.";
  return { hint, rotation: next };
}