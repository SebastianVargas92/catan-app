import { describe, expect, it } from "vitest";
import {
  createDefaultPlayerStats,
  getPlayerTotalPoints,
  getPlayersWithZeroPoints,
} from "./playerStats";

describe("playerStats helpers", () => {
  it("computes total points including bonuses and cards", () => {
    const stats = {
      ...createDefaultPlayerStats(),
      expansionPoints: 4,
      victoryCardPoints: 2,
      roadsWin: true,
      knightsWin: true,
    };

    expect(getPlayerTotalPoints(stats)).toBe(10);
  });

  it("returns players with zero total points", () => {
    const players = [
      { id: "1", name: "Ana" },
      { id: "2", name: "Luis" },
    ];

    const statsByPlayer = {
      "1": createDefaultPlayerStats(),
      "2": {
        ...createDefaultPlayerStats(),
        victoryCardPoints: 3,
      },
    };

    expect(getPlayersWithZeroPoints(players, statsByPlayer)).toEqual(["Ana"]);
  });
});
