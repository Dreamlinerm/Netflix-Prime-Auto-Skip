import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StatisticsPage from "./StatisticsPage";

const { chartCreated, chartDestroyed, chartInstances } = vi.hoisted(() => ({
  chartCreated: vi.fn(),
  chartDestroyed: vi.fn(),
  chartInstances: [] as Array<{
    options: { scales: { x: { min: number; max: number } } };
    chartArea: { left: number; right: number; top: number; bottom: number };
    width: number;
    height: number;
    scales: { x: { getValueForPixel: (pixel: number) => number } };
    update: ReturnType<typeof vi.fn>;
  }>,
}));

vi.mock("chart.js", () => ({
  Chart: class {
    options: { scales: { x: { min: number; max: number } } };
    chartArea = { left: 40, right: 560, top: 10, bottom: 220 };
    width = 600;
    height = 250;
    scales: { x: { getValueForPixel: (pixel: number) => number } };
    update = vi.fn();

    static register() {}

    constructor(...args: unknown[]) {
      chartCreated(...args);
      this.options = (
        args[1] as { options: { scales: { x: { min: number; max: number } } } }
      ).options;
      this.scales = {
        x: {
          getValueForPixel: (pixel) => {
            const { min, max } = this.options.scales.x;
            return (
              min +
              ((pixel - this.chartArea.left) /
                (this.chartArea.right - this.chartArea.left)) *
                (max - min)
            );
          },
        },
      };
      chartInstances.push(this);
    }

    destroy() {
      chartDestroyed();
    }
  },
  LineController: {},
  LineElement: {},
  LinearScale: {},
  PointElement: {},
  Tooltip: {},
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  chartInstances.splice(0);
});

describe("StatisticsPage", () => {
  it("shows local historical data and switches series without fetching from GitHub", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<StatisticsPage />);

    expect(screen.getByLabelText("Data series")).toHaveValue("totalUsers");
    expect(
      screen.getByRole("img", { name: /Total users from/ }),
    ).toHaveAccessibleName(
      /Events: Jan 2, 2024, chip\.de; Apr 1, 2025, gigazine\.net; Sep 23, 2026, softonic\.com/,
    );

    const [, chartConfig] = chartCreated.mock.calls[0];
    const eventPlugin = (
      chartConfig as {
        plugins: Array<{ afterLayout?: (chart: never) => void }>;
      }
    ).plugins[0];
    act(() => {
      eventPlugin.afterLayout?.({
        ctx: {
          save: vi.fn(),
          restore: vi.fn(),
          measureText: (text: string) => ({ width: text.length * 7 }),
        },
        chartArea: { left: 0, right: 600, top: 10 },
        scales: {
          x: {
            getPixelForValue: (value: number) =>
              value < 1720000000000 ? 120 : value < 1800000000000 ? 300 : 500,
          },
        },
      } as never);
    });

    expect(
      screen.getByRole("link", { name: "chip.de, Jan 2, 2024" }),
    ).toHaveAttribute(
      "href",
      "https://www.chip.de/download/browser-addons/streaming-enhanced-netflix-disney-prime-video-fuer-google-chrome_53e0a2c0-2289-48ce-bdc0-9da4adcd593e.html",
    );
    expect(
      screen.getByRole("link", { name: "chip.de, Jan 2, 2024" }),
    ).toHaveStyle({ left: "92.5px" });
    expect(
      screen.getByRole("link", { name: "gigazine.net, Apr 1, 2025" }),
    ).toHaveAttribute(
      "href",
      "https://gigazine.net/gsc_news/en/20250401-streaming-enhanced-netflix-prime-auto-skip/#gsc.tab=0",
    );
    expect(
      screen.getByRole("link", { name: "softonic.com, Sep 23, 2026" }),
    ).toHaveAttribute(
      "href",
      "https://jsx-preview.fr.softonic.com/chrome/extension",
    );
    expect(screen.getByText("Latest estimate").parentElement).toHaveTextContent(
      /\d/,
    );
    fireEvent.change(screen.getByLabelText("Data series"), {
      target: { value: "edgeUsers" },
    });
    expect(
      screen.getByRole("img", { name: /Edge users from/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Latest recorded").parentElement).toHaveTextContent(
      /\d/,
    );
    expect(screen.getByText("Weekly users")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(chartCreated).toHaveBeenCalledTimes(2);
    expect(chartDestroyed).toHaveBeenCalledTimes(1);
  });

  it("shows the computed downloads series and explains its estimates", () => {
    render(<StatisticsPage />);
    fireEvent.change(screen.getByLabelText("Data series"), {
      target: { value: "totalDownloads" },
    });
    expect(
      screen.getByRole("img", { name: /Total downloads from/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Latest estimate")).toBeInTheDocument();
    expect(
      screen.getByText(/Edge monthly downloads are spread evenly/),
    ).toBeInTheDocument();
  });

  it("selects and resets a date range by dragging across the chart", () => {
    render(<StatisticsPage />);
    const canvas = screen.getByRole("img", { name: /Total users from/ });
    const chart = chartInstances[0];
    const initialMin = chart.options.scales.x.min;
    const initialMax = chart.options.scales.x.max;
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 600,
      bottom: 250,
      width: 600,
      height: 250,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      button: 0,
      clientX: 140,
      clientY: 100,
    });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 460, clientY: 100 });
    fireEvent.pointerUp(canvas, {
      pointerId: 1,
      button: 0,
      clientX: 460,
      clientY: 100,
    });

    const selectedChart = chartInstances[chartInstances.length - 1];
    expect(selectedChart.options.scales.x.min).toBeGreaterThan(initialMin);
    expect(selectedChart.options.scales.x.max).toBeLessThan(initialMax);
    expect(screen.getByText(/^Selected range:/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset range" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset range" }));
    const resetChart = chartInstances[chartInstances.length - 1];
    expect(resetChart.options.scales.x.min).toBe(initialMin);
    expect(resetChart.options.scales.x.max).toBe(initialMax);
    expect(screen.getByText(/Drag across the chart/)).toBeInTheDocument();
  });
});
