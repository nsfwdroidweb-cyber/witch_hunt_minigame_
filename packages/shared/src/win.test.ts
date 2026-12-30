import { describe, expect, it } from "vitest";
import { checkWin } from "./win.js";

describe("checkWin", () => {
  it("pilgrims win when no coven alive", () => {
    const r = checkWin([
      { seatIndex: 0, alive: true, roleId: "wayfarer" },
      { seatIndex: 1, alive: false, roleId: "witch" },
    ]);
    expect(r?.winner).toBe("pilgrim");
  });

  it("coven wins when no pilgrims remain", () => {
    const r = checkWin([
      { seatIndex: 0, alive: false, roleId: "wayfarer" },
      { seatIndex: 1, alive: true, roleId: "witch" },
    ]);
    expect(r?.winner).toBe("coven");
  });

  it("coven wins at parity 2v2", () => {
    const r = checkWin([
      { seatIndex: 0, alive: true, roleId: "wayfarer" },
      { seatIndex: 1, alive: true, roleId: "wayfarer" },
      { seatIndex: 2, alive: true, roleId: "witch" },
      { seatIndex: 3, alive: true, roleId: "witch" },
    ]);
    expect(r?.winner).toBe("coven");
  });
});