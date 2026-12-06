import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Chart,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type Plugin,
} from "chart.js";
import { PageHeading } from "@/pages_streaming/StreamingShared";
import {
  getStatisticPoints,
  statisticSeries,
  type StatisticPoint,
} from "@/pages_streaming/statisticsData";
import "@/pages_streaming/StatisticsPage.css";
import { useLocale } from "@/i18n/locale";
import { pressMentions } from "@/pages_streaming/StreamingData";

const starHistoryUrl =
  "https://www.star-history.com/?repos=dreamlinerm%2Fnetflix-prime-auto-skip&type=date&legend=top-left";
const starChartUrl =
  "https://api.star-history.com/svg?repos=Dreamlinerm%2FNetflix-Prime-Auto-Skip&type=Date";
const featuredEvents = pressMentions.map((event) => ({
  ...event,
  timestamp: Date.parse(`${event.date}T00:00:00Z`),
}));

Chart.register(LineController, LineElement, LinearScale, PointElement, Tooltip);

function useFormats() {
  const { language } = useLocale();
  return useMemo(() => {
    const numberFormat = new Intl.NumberFormat(language, {
      maximumFractionDigits: 2,
    });
    const dateFormat = new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeZone: "UTC",
    });
    const displayDate = (date: string) =>
      dateFormat.format(new Date(`${date}T00:00:00Z`));
    return { numberFormat, dateFormat, displayDate };
  }, [language]);
}

function HistoryChart({
  points,
  label,
  dailyOnly,
}: {
  points: StatisticPoint[];
  label: string;
  dailyOnly: boolean;
}) {
  const { t } = useLocale();
  const { numberFormat, dateFormat, displayDate } = useFormats();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [eventPositions, setEventPositions] = useState<
    { event: (typeof featuredEvents)[number]; left: number; top: number }[]
  >([]);
  const [selection, setSelection] = useState<{
    startX: number;
    currentX: number;
    top: number;
    height: number;
  } | null>(null);
  const [selectedRange, setSelectedRange] = useState<{
    min: number;
    max: number;
  } | null>(null);
  const dragStart = useRef<{ pointerId: number; x: number } | null>(null);
  const chartRef = useRef<Chart<"line"> | null>(null);
  const minimumDate = Math.min(
    Date.parse(`${points[0].date}T00:00:00Z`),
    featuredEvents[0].timestamp,
  );
  const maximumDate = Math.max(
    Date.parse(`${points[points.length - 1].date}T00:00:00Z`),
    featuredEvents[featuredEvents.length - 1].timestamp,
  );
  const maximum = Math.max(...points.map((point) => point.count));

  const pointerPosition = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const chart = chartRef.current;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!chart || rect.width === 0 || rect.height === 0) return null;

    return {
      x: ((event.clientX - rect.left) * chart.width) / rect.width,
      y: ((event.clientY - rect.top) * chart.height) / rect.height,
    };
  };

  const startSelection = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    const chart = chartRef.current;
    const position = pointerPosition(event);
    if (!chart || !position) return;

    const { left, right, top, bottom } = chart.chartArea;
    if (
      position.x < left ||
      position.x > right ||
      position.y < top ||
      position.y > bottom
    )
      return;

    dragStart.current = { pointerId: event.pointerId, x: position.x };
    setSelection({
      startX: position.x,
      currentX: position.x,
      top,
      height: bottom - top,
    });
    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const updateSelection = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const chart = chartRef.current;
    const start = dragStart.current;
    const position = pointerPosition(event);
    if (!chart || !start || start.pointerId !== event.pointerId || !position)
      return;

    const { left, right } = chart.chartArea;
    setSelection(
      (current) =>
        current && {
          ...current,
          currentX: Math.min(right, Math.max(left, position.x)),
        },
    );
  };

  const finishSelection = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const chart = chartRef.current;
    const start = dragStart.current;
    const position = pointerPosition(event);
    if (!chart || !start || start.pointerId !== event.pointerId || !position)
      return;

    dragStart.current = null;
    setSelection(null);
    const { left, right } = chart.chartArea;
    const endX = Math.min(right, Math.max(left, position.x));
    if (Math.abs(endX - start.x) < 8) return;

    const firstDate = chart.scales.x.getValueForPixel(start.x);
    const lastDate = chart.scales.x.getValueForPixel(endX);
    if (firstDate === undefined || lastDate === undefined) return;
    const range = {
      min: Math.min(firstDate, lastDate),
      max: Math.max(firstDate, lastDate),
    };
    setSelectedRange(range);
  };

  const resetSelection = () => {
    setSelectedRange(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setEventPositions([]);
    const colors = getComputedStyle(canvas);
    const eventMarkerPlugin: Plugin<"line"> = {
      id: "statisticsEvents",
      afterLayout(chart) {
        const {
          ctx,
          chartArea,
          scales: { x },
        } = chart;
        ctx.save();
        ctx.font = "12px sans-serif";
        const positions = featuredEvents.flatMap((event) => {
          const xPosition = x.getPixelForValue(event.timestamp);
          if (xPosition < chartArea.left || xPosition > chartArea.right)
            return [];
          const labelWidth = ctx.measureText(event.label).width;
          const fullLabelWidth = labelWidth + 6;
          const left = Math.min(
            Math.max(xPosition - fullLabelWidth / 2, chartArea.left),
            chartArea.right - fullLabelWidth,
          );
          return [{ event, left, top: chartArea.top + 3 }];
        });
        ctx.restore();
        setEventPositions(positions);
      },
      afterDatasetsDraw(chart) {
        const {
          ctx,
          chartArea,
          scales: { x },
        } = chart;
        ctx.save();
        ctx.setLineDash([4, 3]);

        for (const event of featuredEvents) {
          const xPosition = x.getPixelForValue(event.timestamp);
          if (xPosition < chartArea.left || xPosition > chartArea.right)
            continue;

          ctx.strokeStyle = colors
            .getPropertyValue("--color-neutral-content")
            .trim();
          ctx.beginPath();
          ctx.moveTo(xPosition, chartArea.top + 22);
          ctx.lineTo(xPosition, chartArea.bottom);
          ctx.stroke();
        }

        ctx.restore();
      },
    };

    const chart = new Chart(canvas, {
      type: "line",
      data: {
        datasets: [
          {
            label,
            data: points.map((point) => ({
              x: Date.parse(`${point.date}T00:00:00Z`),
              y: point.count,
            })),
            borderColor: colors.getPropertyValue("--color-accent").trim(),
            backgroundColor: colors.getPropertyValue("--color-accent").trim(),
            borderWidth: 2,
            spanGaps: dailyOnly ? 86_400_000 : false,
            pointRadius: points.length === 1 ? 3 : dailyOnly ? 1 : 0,
            pointHoverRadius: 4,
            pointHitRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "nearest", intersect: false, axis: "x" },
        scales: {
          x: {
            type: "linear",
            min: selectedRange?.min ?? minimumDate,
            max: selectedRange?.max ?? maximumDate,
            grid: { display: false },
            ticks: {
              color: colors.getPropertyValue("--color-neutral-content").trim(),
              maxTicksLimit: 5,
              callback: (value) => dateFormat.format(new Date(Number(value))),
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: colors.getPropertyValue("--color-border").trim() },
            ticks: {
              color: colors.getPropertyValue("--color-neutral-content").trim(),
              maxTicksLimit: 5,
              callback: (value) => numberFormat.format(Number(value)),
            },
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              title: (items) => displayDate(points[items[0].dataIndex].date),
              label: (item) => {
                const point = points[item.dataIndex];
                const value = `${label}: ${numberFormat.format(point.count)}`;
                return point.edgeIncluded === false
                  ? [value, t("statistics.edgeUnavailableMonth")]
                  : value;
              },
            },
          },
        },
      },
      plugins: [eventMarkerPlugin],
    });
    chartRef.current = chart;
    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, [
    label,
    points,
    dailyOnly,
    selectedRange,
    minimumDate,
    maximumDate,
    t,
    numberFormat,
    dateFormat,
    displayDate,
  ]);

  return (
    <>
      <div className="statistics-chart-toolbar">
        <span>
          {selectedRange
            ? t("statistics.selectedRange", {
                from: displayDate(
                  new Date(selectedRange.min).toISOString().slice(0, 10),
                ),
                to: displayDate(
                  new Date(selectedRange.max).toISOString().slice(0, 10),
                ),
              })
            : t("statistics.dragHint")}
        </span>
        {selectedRange && (
          <button type="button" onClick={resetSelection}>
            {t("statistics.resetRange")}
          </button>
        )}
      </div>
      <div className="statistics-chart">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t("statistics.chartLabel", {
            series: label,
            from: displayDate(points[0].date),
            to: displayDate(points[points.length - 1].date),
            peak: numberFormat.format(maximum),
            events: featuredEvents
              .map((event) => `${displayDate(event.date)}, ${event.label}`)
              .join("; "),
          })}
          onPointerDown={startSelection}
          onPointerMove={updateSelection}
          onPointerUp={finishSelection}
          onPointerCancel={() => {
            dragStart.current = null;
            setSelection(null);
          }}
        />
        {selection && (
          <div
            className="statistics-range-selection"
            style={{
              left: Math.min(selection.startX, selection.currentX),
              top: selection.top,
              width: Math.abs(selection.currentX - selection.startX),
              height: selection.height,
            }}
          />
        )}
        {eventPositions.map(({ event, left, top }) => (
          <a
            key={event.date}
            className="statistics-event-link"
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${event.label}, ${displayDate(event.date)}`}
            style={{ left, top }}
          >
            {event.label}
          </a>
        ))}
      </div>
    </>
  );
}

function StatisticsPage() {
  const { t } = useLocale();
  const { numberFormat, displayDate } = useFormats();
  const [selectedId, setSelectedId] = useState<string>(statisticSeries[0].id);
  const [starChartError, setStarChartError] = useState(false);
  const selected =
    statisticSeries.find((series) => series.id === selectedId) ??
    statisticSeries[0];

  const points = useMemo(() => {
    try {
      return getStatisticPoints(selected);
    } catch (reason) {
      console.error(`Unable to parse ${selected.label} statistics`, reason);
      return null;
    }
  }, [selected]);

  const selectedLabel = t(`statistics.series.${selected.id}.label`);
  const selectedInterval = t(`statistics.series.${selected.id}.interval`);
  const latest = points?.[points.length - 1];
  const peak = points?.reduce((highest, point) =>
    point.count > highest.count ? point : highest,
  );

  return (
    <section className="statistics-page">
      <PageHeading title={t("statistics.title")} />

      <section
        className="statistics-panel"
        aria-labelledby="store-history-title"
      >
        <div className="statistics-panel-heading">
          <div>
            <p className="statistics-eyebrow">
              {t("statistics.storesEyebrow")}
            </p>
            <h2 id="store-history-title">{t("statistics.usersTitle")}</h2>
          </div>
          <label className="statistics-select">
            <span>{t("statistics.dataSeries")}</span>
            <select
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {statisticSeries.map((series) => (
                <option key={series.id} value={series.id}>
                  {t(`statistics.series.${series.id}.label`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!points ? (
          <p className="statistics-status" role="alert">
            {t("statistics.readError")}
          </p>
        ) : (
          latest && (
            <>
              <div className="statistics-summary">
                <div>
                  <span>
                    {"calculate" in selected
                      ? t("statistics.latestEstimate")
                      : t("statistics.latestRecorded")}
                  </span>
                  <strong>{numberFormat.format(latest.count)}</strong>
                  <small>
                    {displayDate(latest.date)}
                    {latest.edgeIncluded === false
                      ? ` · ${t("statistics.edgeUnavailable")}`
                      : ""}
                  </small>
                </div>
                {peak && (
                  <div>
                    <span>
                      {"calculate" in selected
                        ? t("statistics.peakEstimate")
                        : t("statistics.peakRecorded")}
                    </span>
                    <strong>{numberFormat.format(peak.count)}</strong>
                    <small>
                      {selectedInterval}
                      {peak.edgeIncluded === false
                        ? ` · ${t("statistics.edgeUnavailable")}`
                        : ""}
                    </small>
                  </div>
                )}
              </div>
              <h3>
                {selectedLabel} <span>· {selectedInterval}</span>
              </h3>
              <HistoryChart
                points={points}
                label={selectedLabel}
                dailyOnly={"calculate" in selected}
              />
            </>
          )
        )}
      </section>

      <section className="statistics-panel" aria-labelledby="stars-title">
        <div className="statistics-panel-heading">
          <div>
            <p className="statistics-eyebrow">
              {t("statistics.openSourceEyebrow")}
            </p>
            <h2 id="stars-title">{t("statistics.starsTitle")}</h2>
          </div>
        </div>
        {starChartError ? (
          <p className="statistics-status" role="status">
            {t("statistics.starChartError")}
          </p>
        ) : (
          <a
            className="statistics-star-chart"
            href={starHistoryUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src={starChartUrl}
              alt={t("statistics.starChartAlt")}
              onError={() => setStarChartError(true)}
            />
          </a>
        )}
        <a
          className="statistics-source"
          href={starHistoryUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("statistics.viewOnStarHistory")}
        </a>
      </section>
      <p className="statistics-privacy">{t("statistics.starPrivacy")}</p>
    </section>
  );
}

export default StatisticsPage;
