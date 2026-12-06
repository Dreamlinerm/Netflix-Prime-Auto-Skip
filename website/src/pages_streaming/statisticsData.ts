import chromeDownloads from "@/assets/data/chromeDownloads.json";
import chromeUninstall from "@/assets/data/chromeUninstall.json";
import chromeUsers from "@/assets/data/chromeUsers.json";
import edgeDownloads from "@/assets/data/edgeDownloads.json";
import edgeUsers from "@/assets/data/edgeUsers.json";
import firefoxDownloads from "@/assets/data/firefoxDownloads.json";
import firefoxUsers from "@/assets/data/firefoxUsers.json";

export type StatisticPoint = {
  date: string;
  count: number;
  edgeIncluded?: boolean;
};

export const statisticSeries = [
  {
    id: "totalUsers",
    label: "Total users",
    interval: "Estimated users",
    calculate: () =>
      calculateTotal(
        "users",
        parseStatistics(chromeUsers),
        parseStatistics(firefoxUsers),
        parseStatistics(edgeUsers),
      ),
  },
  {
    id: "totalDownloads",
    label: "Total downloads",
    interval: "Estimated downloads per day",
    calculate: () =>
      calculateTotal(
        "downloads",
        parseStatistics(chromeDownloads),
        parseStatistics(firefoxDownloads),
        parseStatistics(edgeDownloads),
      ),
  },
  {
    id: "chromeUninstall",
    label: "Chrome uninstalls",
    interval: "Uninstalls per day",
    source: chromeUninstall,
  },
  {
    id: "chromeUsers",
    label: "Chrome users",
    interval: "Daily users",
    source: chromeUsers,
  },
  {
    id: "firefoxUsers",
    label: "Firefox users",
    interval: "Daily users",
    source: firefoxUsers,
  },
  {
    id: "edgeUsers",
    label: "Edge users",
    interval: "Weekly users",
    source: edgeUsers,
  },
  {
    id: "chromeDownloads",
    label: "Chrome downloads",
    interval: "Downloads per day",
    source: chromeDownloads,
  },
  {
    id: "firefoxDownloads",
    label: "Firefox downloads",
    interval: "Downloads per day",
    source: firefoxDownloads,
  },
  {
    id: "edgeDownloads",
    label: "Edge downloads",
    interval: "Downloads per month",
    source: edgeDownloads,
  },
] as const;

export type StatisticSeries = (typeof statisticSeries)[number];

export function getStatisticPoints(series: StatisticSeries): StatisticPoint[] {
  return "source" in series
    ? parseStatistics(series.source)
    : series.calculate();
}

export function calculateTotal(
  kind: "users" | "downloads",
  chrome: StatisticPoint[],
  firefox: StatisticPoint[],
  edge: StatisticPoint[],
): StatisticPoint[] {
  const dailyMap = (points: StatisticPoint[]) => {
    const result = new Map<string, number>();
    for (const point of points) {
      const previous = result.get(point.date);
      if (previous !== undefined && previous !== point.count) {
        throw new Error(`Conflicting daily statistics for ${point.date}`);
      }
      result.set(point.date, point.count);
    }
    return result;
  };
  const chromeByDate = dailyMap(chrome);
  const firefoxByDate = dailyMap(firefox);
  const edgeByMonth = new Map<string, { sum: number; count: number }>();

  for (const point of edge) {
    const month = point.date.slice(0, 7);
    const entry = edgeByMonth.get(month) ?? { sum: 0, count: 0 };
    if (kind === "downloads" && entry.count > 0) {
      throw new Error(`Duplicate monthly Edge downloads for ${month}`);
    }
    edgeByMonth.set(month, {
      sum: entry.sum + point.count,
      count: entry.count + 1,
    });
  }

  const totals: StatisticPoint[] = [];
  for (const [date, chromeCount] of chromeByDate) {
    const firefoxCount = firefoxByDate.get(date);
    if (firefoxCount === undefined) continue;
    const month = date.slice(0, 7);
    const edgeEntry = edgeByMonth.get(month);
    const [year, monthNumber] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const edgeAverage = edgeEntry
      ? edgeEntry.sum / (kind === "users" ? edgeEntry.count : daysInMonth)
      : 0;
    totals.push({
      date,
      count: chromeCount + firefoxCount + edgeAverage,
      edgeIncluded: !!edgeEntry,
    });
  }
  if (!totals.length)
    throw new Error("No dates have both Chrome and Firefox statistics");
  return totals.sort((a, b) => a.date.localeCompare(b.date));
}

function normalizeDate(value: string): string {
  const germanDate = /^(\d{2})\.(\d{2})\.(\d{2})$/.exec(value);
  const date = germanDate
    ? `20${germanDate[3]}-${germanDate[2]}-${germanDate[1]}`
    : value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new Error("Invalid statistics date");
  const parsed = new Date(`${date}T00:00:00Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new Error("Invalid statistics date");
  }
  return date;
}

export function parseStatistics(source: unknown): StatisticPoint[] {
  if (!Array.isArray(source) || source.length === 0)
    throw new Error("Statistics data is empty or invalid");

  return source
    .map((record: unknown) => {
      if (
        typeof record !== "object" ||
        record === null ||
        !("date" in record) ||
        !("count" in record) ||
        typeof record.date !== "string" ||
        typeof record.count !== "number" ||
        !Number.isSafeInteger(record.count) ||
        record.count < 0
      ) {
        throw new Error("Invalid statistics record");
      }
      return { date: normalizeDate(record.date), count: record.count };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
