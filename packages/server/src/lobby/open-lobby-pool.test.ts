import { describe, expect, it } from "vitest";
import {
  bootstrapLobbiesToCreate,
  lobbiesToAddAfterCapacityEvent,
} from "./open-lobby-pool.js";

describe("lobby pool increment", () => {
  it("bootstraps to 10 tables on empty worker", () => {
    expect(bootstrapLobbiesToCreate(0, 10, 32)).toBe(10);
    expect(bootstrapLobbiesToCreate(7, 10, 32)).toBe(3);
    expect(bootstrapLobbiesToCreate(10, 10, 32)).toBe(0);
  });

  it("adds one lobby when a table fills below the 10-slot browser window", () => {
    expect(lobbiesToAddAfterCapacityEvent(9, 10, 10, 32)).toBe(1);
    expect(lobbiesToAddAfterCapacityEvent(10, 11, 10, 32)).toBe(0);
    expect(lobbiesToAddAfterCapacityEvent(9, 32, 10, 32)).toBe(0);
  });
});