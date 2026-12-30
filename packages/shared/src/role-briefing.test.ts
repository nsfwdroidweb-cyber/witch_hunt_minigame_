import { describe, expect, it } from "vitest";
import {
  roleJournalLinesOnDayVoteOpen,
  roleJournalLinesOnDeal,
  roleJournalLinesOnNightBegin,
  rolePlayerBrief,
} from "./role-briefing.js";

describe("rolePlayerBrief", () => {
  it("keeps voting notes only where extra rules need a second line", () => {
    expect(rolePlayerBrief("false_witness").votingNotes).toHaveLength(1);
    expect(rolePlayerBrief("village_hag").votingNotes).toHaveLength(1);
    expect(rolePlayerBrief("elder").votingNotes).toHaveLength(0);
    expect(rolePlayerBrief("witch").votingNotes).toHaveLength(0);
  });
});

describe("roleJournalLinesOnDeal", () => {
  it("witch deal avoids repeating night kill copy", () => {
    const text = roleJournalLinesOnDeal("witch").join(" ");
    expect(text).toContain("Coven");
    expect(text).not.toContain("Coven kill step");
    expect(text).not.toContain("sister witch");
  });

  it("starts with role title", () => {
    const lines = roleJournalLinesOnDeal("seer");
    expect(lines[0]).toContain("Seer");
    expect(lines.some((l) => l.includes("inspect"))).toBe(true);
  });

  it("village hag deal avoids redundant cast-out paragraphs", () => {
    const lines = roleJournalLinesOnDeal("village_hag");
    expect(lines).toHaveLength(3);
    const joined = lines.join(" ");
    expect(joined).not.toMatch(/Circle vote/i);
    expect(joined).toContain("Cast-out");
  });
});

describe("roleJournalLinesOnNightBegin", () => {
  it("confessor first night avoids repeating deal question copy", () => {
    const lines = roleJournalLinesOnNightBegin("confessor", 1);
    const joined = lines.join(" ");
    expect(joined).toContain("glowing ability");
    expect(joined).not.toContain("tap one player");
    expect(joined).not.toMatch(/Question \(once\)/);
  });
});

describe("roleJournalLinesOnDayVoteOpen", () => {
  it("reminds every role on vote day and witch hunter from vote day 2", () => {
    expect(roleJournalLinesOnDayVoteOpen("wayfarer", 1)[0]).toContain("Day vote is open");
    expect(roleJournalLinesOnDayVoteOpen("witchfinder", 1)).toHaveLength(1);
    expect(
      roleJournalLinesOnDayVoteOpen("witchfinder", 2).some((l) => l.includes("Lone shot"))
    ).toBe(true);
  });
});