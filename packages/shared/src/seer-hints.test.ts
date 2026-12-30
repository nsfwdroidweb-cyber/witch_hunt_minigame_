import { describe, expect, it } from "vitest";
import { ROLE_DISPLAY, type RoleId } from "./constants.js";
import { nextInvestigationHint, nextSeerHint } from "./seer-hints.js";

const READABLE_HINT_ROLES: RoleId[] = [
  "wayfarer",
  "doubter",
  "constable",
  "seer",
  "witchfinder",
  "elder",
  "binder",
  "confessor",
  "matriarch",
  "false_witness",
  "mad_prophet",
];

describe("nextSeerHint", () => {
  it("cycles readable hints for pilgrims", () => {
    const rot = new Map();
    const a = nextSeerHint("wayfarer", rot);
    const b = nextSeerHint("wayfarer", a.rotation);
    expect(a.hint).not.toEqual(b.hint);
  });

  it("garbles witch for legacy seer helper", () => {
    const { hint } = nextSeerHint("witch", new Map());
    expect(hint).toContain("cauldron");
  });
});

describe("nextInvestigationHint", () => {
  it("garbles coven targets for pilgrim investigators", () => {
    const { hint } = nextInvestigationHint("seer", "witch", new Map());
    expect(hint).toMatch(/cauldron|static|forbidden/i);
  });

  it("reads pilgrim targets for seer", () => {
    const { hint } = nextInvestigationHint("seer", "wayfarer", new Map());
    expect(hint.length).toBeGreaterThan(10);
    expect(hint).not.toContain("░");
  });
});

describe("readable hint copy", () => {
  it("does not embed display role titles in descriptive hints", () => {
    const titles = Object.values(ROLE_DISPLAY);
    for (const roleId of READABLE_HINT_ROLES) {
      for (let i = 0; i < 3; i++) {
        const rot = new Map<RoleId, number>();
        for (let j = 0; j < i; j++) rot.set(roleId, j + 1);
        const { hint } = nextSeerHint(roleId, rot);
        for (const title of titles) {
          expect(hint).not.toContain(title);
        }
      }
    }
  });
});