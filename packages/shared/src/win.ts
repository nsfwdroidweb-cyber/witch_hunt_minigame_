import { ROLE_FACTION, type Faction, type RoleId } from "./constants.js";

export type SeatRoster = {
  seatIndex: number;
  alive: boolean;
  roleId: RoleId;
};

export function factionOf(roleId: RoleId): Faction {
  return ROLE_FACTION[roleId];
}

export function countActiveByFaction(roster: SeatRoster[]): {
  pilgrim: number;
  coven: number;
} {
  let pilgrim = 0;
  let coven = 0;
  for (const s of roster) {
    if (!s.alive) continue;
    const f = factionOf(s.roleId);
    if (f === "pilgrim") pilgrim++;
    else if (f === "coven") coven++;
  }
  return { pilgrim, coven };
}

export type WinResult =
  | { winner: "pilgrim" | "coven"; reason: string }
  | null;

/** Win checks — docs/rules.md */
export function checkWin(roster: SeatRoster[]): WinResult {
  const { pilgrim, coven } = countActiveByFaction(roster);
  if (coven === 0) {
    return { winner: "pilgrim", reason: "All Coven eliminated." };
  }
  if (pilgrim === 0 && coven > 0) {
    return { winner: "coven", reason: "No pilgrims remain." };
  }
  if (coven >= pilgrim) {
    return { winner: "coven", reason: "Coven reached parity." };
  }
  return null;
}