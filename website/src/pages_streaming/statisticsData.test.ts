import { describe, expect, it } from "vitest";
import {
  calculateTotal,
  getStatisticPoints,
  parseStatistics,
  statisticSeries,
} from "./statisticsData";

describe("parseStatistics", () => {
  it("normalizes dates and sorts JSON records chronologically", () => {
    expect(
      parseStatistics([
        { count: 12, date: "2026-07-07", end: "2026-07-07" },
        { date: "26.02.26", count: 40 },
        { date: "2025-01-01", count: 0 },
      ]),
    ).toEqual([
      { date: "2025-01-01", count: 0 },
      { date: "2026-02-26", count: 40 },
      { date: "2026-07-07", count: 12 },
    ]);
  });

  it("rejects invalid or empty data instead of reporting misleading figures", () => {
    expect(() => parseStatistics([])).toThrow();
    expect(() => parseStatistics([{ date: "2026-02-30", count: 5 }])).toThrow();
    expect(() =>
      parseStatistics([{ date: "2026-01-01", count: -5 }]),
    ).toThrow();
    expect(() =>
      parseStatistics([{ date: "2026-01-01", count: "5" }]),
    ).toThrow();
  });

  it("reads every locally imported data series", () => {
    for (const series of statisticSeries) {
      expect(getStatisticPoints(series).length).toBeGreaterThan(0);
    }
  });

  describe("calculateTotal", () => {
    const chrome = [
      { date: "2024-02-01", count: 10 },
      { date: "2024-02-02", count: 20 },
      { date: "2024-03-01", count: 30 },
      { date: "2024-03-02", count: 40 },
    ];
    const firefox = [
      { date: "2024-02-01", count: 2 },
      { date: "2024-02-02", count: 3 },
      { date: "2024-03-01", count: 4 },
      { date: "2024-03-03", count: 5 },
    ];

    it("averages Edge weekly users by month and marks months without Edge", () => {
      const edge = [
        { date: "2024-02-04", count: 100 },
        { date: "2024-02-11", count: 200 },
      ];
      expect(calculateTotal("users", chrome, firefox, edge)).toEqual([
        { date: "2024-02-01", count: 162, edgeIncluded: true },
        { date: "2024-02-02", count: 173, edgeIncluded: true },
        { date: "2024-03-01", count: 34, edgeIncluded: false },
      ]);
    });

    it("spreads Edge monthly downloads across the actual number of days", () => {
      const edge = [
        { date: "2024-02-01", count: 58 },
        { date: "2024-03-01", count: 31 },
      ];
      expect(calculateTotal("downloads", chrome, firefox, edge)).toEqual([
        { date: "2024-02-01", count: 14, edgeIncluded: true },
        { date: "2024-02-02", count: 25, edgeIncluded: true },
        { date: "2024-03-01", count: 35, edgeIncluded: true },
      ]);
    });

    it("deduplicates identical daily records and rejects conflicting or missing data", () => {
      expect(
        calculateTotal("users", [chrome[0], chrome[0]], firefox, []),
      ).toEqual([{ date: "2024-02-01", count: 12, edgeIncluded: false }]);
      expect(() =>
        calculateTotal(
          "users",
          [chrome[0], { ...chrome[0], count: 99 }],
          firefox,
          [],
        ),
      ).toThrow("Conflicting");
      expect(() =>
        calculateTotal("downloads", chrome, firefox, [
          { date: "2024-02-01", count: 1 },
          { date: "2024-02-02", count: 2 },
        ]),
      ).toThrow("Duplicate");
      expect(() =>
        calculateTotal("users", [chrome[0]], [firefox[3]], []),
      ).toThrow("No dates");
    });
  });
});
