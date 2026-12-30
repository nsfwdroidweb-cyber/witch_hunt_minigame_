import { ROLE_DISPLAY, type Faction, type PrivateEnvelope, type PublicEnvelope, type RoleId } from "@witch-hunt/shared";

const DEPUTY_ROLE_IDS = new Set<RoleId>([
  "herbalist",
  "seer",
  "constable",
  "witchfinder",
  "elder",
  "confessor",
  "binder",
  "village_hag",
]);

function roleChatToneClass(roleId: RoleId, faction: Faction): string {
  if (faction === "coven") return "chat-role--killer";
  if (DEPUTY_ROLE_IDS.has(roleId)) return "chat-role--deputy";
  return "chat-role--pilgrim";
}

export type ChatStatus = {
  roundLine: string;
  roleHtml: string | null;
  rolePlain: string | null;
  roleToneClass: string | null;
};

export function buildChatStatus(
  publicState: PublicEnvelope | null,
  privateState: PrivateEnvelope | null,
  lobbyHint?: string
): ChatStatus {
  if (!publicState || publicState.phase === "lobby") {
    const lore = publicState?.lobby.semiOpenHint ?? "";
    const roundLine = lobbyHint ?? lore;
    if (privateState?.roleId) {
      const label = ROLE_DISPLAY[privateState.roleId] ?? privateState.roleId;
      const faction = privateState.faction ?? "pilgrim";
      return {
        roundLine,
        roleHtml: null,
        rolePlain: label,
        roleToneClass: roleChatToneClass(privateState.roleId, faction),
      };
    }
    return {
      roundLine,
      roleHtml: null,
      rolePlain:
        "Your role is hidden until deal (deck may include a Minister — that is not your assignment yet).",
      roleToneClass: null,
    };
  }

  let roundLine: string;
  if (publicState.phase === "day") {
    const dayNum = publicState.voteDayNumber <= 1 ? 1 : publicState.voteDayNumber;
    if (publicState.day.subphase === "discussion" && publicState.voteDayNumber === 0) {
      roundLine = "Day 1 — Introduction";
    } else if (publicState.day.subphase === "vote") {
      roundLine = `Day ${dayNum} — Vote the witch`;
    } else if (publicState.day.subphase === "hag_cast") {
      roundLine = `Day ${dayNum} — Village Hag cast-out`;
    } else {
      roundLine = `Day ${dayNum}`;
    }
  } else if (publicState.phase === "night") {
    roundLine = `Night ${publicState.nightNumber}`;
  } else {
    roundLine = `Round ${publicState.round}`;
  }
  if (publicState.winner) {
    roundLine += ` — ${publicState.winner.winner} win`;
  }

  if (!privateState?.roleId) {
    return {
      roundLine,
      roleHtml: null,
      rolePlain: "Your role is being assigned…",
      roleToneClass: null,
    };
  }

  const label = ROLE_DISPLAY[privateState.roleId] ?? privateState.roleId;
  const faction = privateState.faction ?? "pilgrim";
  const tone = roleChatToneClass(privateState.roleId, faction);
  let rolePlain = label;
  if (privateState.night.seerResult) {
    const t = privateState.night.seerResult;
    rolePlain += ` · Seer hint (#${t.targetSeatIndex}): ${t.hint}`;
  }
  return {
    roundLine,
    roleHtml: null,
    rolePlain,
    roleToneClass: tone,
  };
}