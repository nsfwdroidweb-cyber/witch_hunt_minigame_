import type { RoleId } from "./constants.js";
import { ROLE_DISPLAY, isCovenMasqueradeRole } from "./constants.js";
import { factionOf } from "./win.js";

/** Player-facing role card copy (match chat + private journal). */
export type RolePlayerBrief = {
  displayTitle: string;
  /** One or two sentences — what the role is for. */
  description: string;
  /** Extra lines when this role has non-standard voting (day, night, or both). */
  votingNotes: readonly string[];
};

const BRIEFS: Record<RoleId, Omit<RolePlayerBrief, "displayTitle">> = {
  wayfarer: {
    description: "Walk with the host, watch faces, and join the day vote.",
    votingNotes: [],
  },
  doubter: {
    description: "A skeptic on the pilgrim road — same vote as any Wayfarer.",
    votingNotes: [],
  },
  herbalist: {
    description: "First night only: shield one pilgrim from a single Coven kill (once per match).",
    votingNotes: [],
  },
  seer: {
    description: "First night only: inspect one soul for a hint, not a name (once per match).",
    votingNotes: [],
  },
  witch: {
    description: "You are Coven. Vote with your sisters to kill each night.",
    votingNotes: [],
  },
  matriarch: {
    description: "Each night: silence one player for the next vote day, then join the coven kill vote.",
    votingNotes: [],
  },
  false_witness: {
    description:
      "Coven +1 masquerade. You win with Coven but do not know who the real witches are.",
    votingNotes: [
      "Night: coven chat read-only (no kill vote). Day: vote with pilgrims to blend in.",
    ],
  },
  mad_prophet: {
    description:
      "Coven +1. Each night: solo kill one living player — not the shared coven vote.",
    votingNotes: [],
  },
  witchfinder: {
    description: "From vote day 2: one lone shot besides the pile-on vote (once per match).",
    votingNotes: [],
  },
  elder: {
    description: "Your day vote counts twice toward the burn tally.",
    votingNotes: [],
  },
  binder: {
    description:
      "First night only: investigate one soul; if Coven, bind them until dawn (once per match).",
    votingNotes: [],
  },
  confessor: {
    description:
      "First night only: question one soul — they get a hint and see your face (once per match).",
    votingNotes: [],
  },
  constable: {
    description:
      "First night only: accuse one soul — Coven burns at dawn; wrong guess, only you are told (once per match).",
    votingNotes: [],
  },
  village_hag: {
    description:
      "Once per match, after the vote closes: cast one player beyond the threshold until dawn (untouchable that night).",
    votingNotes: [
      "When cast-out opens: tap Cast-out, then a portrait or Pass. Pass keeps your charge.",
    ],
  },
};

export function rolePlayerBrief(roleId: RoleId): RolePlayerBrief {
  const base = BRIEFS[roleId];
  return {
    displayTitle: ROLE_DISPLAY[roleId],
    description: base.description,
    votingNotes: base.votingNotes,
  };
}

/** Lines pushed to the owning player's match chat journal after deal. */
export function roleJournalLinesOnDeal(roleId: RoleId): string[] {
  const b = rolePlayerBrief(roleId);
  const lines = [`Your role is the ${b.displayTitle}.`, b.description];
  for (const note of b.votingNotes) {
    lines.push(note);
  }
  return lines;
}

/** Reminders when a vote phase opens (day execution or special shot). */
export function roleJournalLinesOnDayVoteOpen(
  roleId: RoleId,
  voteDayNumber: number
): string[] {
  if (roleId === "village_hag") {
    return [];
  }
  const lines: string[] = [];
  if (roleId !== "constable" && roleId !== "elder") {
    lines.push("Day vote is open — tap a portrait (majority burns the top suspect).");
  }
  if (roleId === "elder") {
    lines.push("Day vote is open — your ballot counts twice.");
  }
  if (roleId === "witchfinder" && voteDayNumber >= 2) {
    lines.push("Lone shot available — tap the glowing ability, then a portrait.");
  }
  return lines;
}

/** Extra lines for seats affected by silence/binding (called from engine when opening vote). */
export function roleJournalLinesOnVoteSuppressed(
  voteSilenced: boolean,
  voteBound: boolean
): string[] {
  if (voteBound) {
    return ["You are bound — no vote or night acts until dawn."];
  }
  if (voteSilenced) {
    return ["You are silenced — you may speak, but cannot vote today."];
  }
  return [];
}

export function roleJournalLinesOnHagCastOpen(): string[] {
  return [
    "Cast-out: tap the glowing Cast-out button, then a portrait or Pass.",
  ];
}

export function roleJournalLinesOnCovenKillStep(roleId: RoleId): string[] {
  if (isCovenMasqueradeRole(roleId)) {
    return ["Listen on coven chat — you cannot join the kill vote."];
  }
  if (roleId === "mad_prophet") {
    return [];
  }
  if (roleId === "witch") {
    return ["Coven kill: tap a portrait — witch majority picks the victim."];
  }
  if (factionOf(roleId) === "coven") {
    return ["Coven kill: tap a portrait — majority rules."];
  }
  return [];
}

/** One batch of owner reminders at night open (deal copy is not repeated here). */
export function roleJournalLinesOnNightBegin(
  roleId: RoleId,
  nightNumber: number
): string[] {
  const lines: string[] = [];
  if (roleId === "mad_prophet") {
    lines.push("Tap Wild stroke when it glows, then a portrait or Pass.");
  }
  if (roleId === "matriarch") {
    lines.push("Tap Silence when it glows, then a portrait or Pass.");
  }
  if (nightNumber === 1) {
    if (
      roleId === "herbalist" ||
      roleId === "seer" ||
      roleId === "constable" ||
      roleId === "confessor" ||
      roleId === "binder"
    ) {
      lines.push("First night: your once-per-match power is ready — tap the glowing ability.");
    }
  }
  lines.push(...roleJournalLinesOnCovenKillStep(roleId));
  return lines;
}

export function roleJournalLinesOnHagCastBlocked(): string[] {
  return [
    "The vote has ended — the Village Hag is choosing cast-out (or pass). You cannot vote until the next day.",
  ];
}