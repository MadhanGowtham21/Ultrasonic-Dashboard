import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { THINGSPEAK_CONFIG } from '../config/thingspeak';
import type { SensorReading } from '../types/sensor';

interface DistanceChartProps {
  readings: SensorReading[];
  averageDistanceCm: number | null;
  isLoading: boolean;
}

interface ChartPoint {
  entryId: number;
  distanceCm: number;
  shortTimeLabel: string;
  timeLabel: string;
  dateLabel: string;
  status: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

function ChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <div className="rounded-lg border border-[#00FF88]/40 bg-[#0B100D]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-lg font-bold tabular-nums text-[#00FF88]">
          {point.distanceCm.toFixed(2)}
        </span>
        <span className="font-mono text-xs text-[#00C978]">{THINGSPEAK_CONFIG.unit}</span>
      </div>
      <div className="mt-1.5 space-y-0.5 text-[11px] text-[#8A9A90]">
        <div className="font-mono tabular-nums text-white">
          {point.dateLabel} · {point.timeLabel}
        </div>
        <div className="font-mono tabular-nums">Entry #{point.entryId}</div>
      </div>
    </div>
  );
}

export function DistanceChart({
  readings,
  averageDistanceCm,
  isLoading,
}: DistanceChartProps) {
  const [showAverageLine, setShowAverageLine] = useState(true);

  const chartData = useMemo<ChartPoint[]>(() => {
    return readings
      .filter((r): r is SensorReading & { distanceCm: number } => r.status === 'Valid' && r.distanceCm !== null)
      .map((r) => ({
        entryId: r.entryId,
        distanceCm: r.distanceCm,
        shortTimeLabel: r.shortTimeLabel,
        timeLabel: r.timeLabel,
        dateLabel: r.dateLabel,
        status: r.status,
      }));
  }, [readings]);

  // Compute tight, readable Y-axis domain so small variations (e.g., 86.98 vs 87.00 cm) stay legible
  const yDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) {
      return [0, 100];
    }
    const values = chartData.map((d) => d.distanceCm);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const spread = max - min;

    if (spread < 0.5) {
      return [Math.max(0, Number((min - 1).toFixed(2))), Number((max + 1).toFixed(2))];
    }

    const padding = spread * 0.2;
    return [
      Math.max(0, Number((min - padding).toFixed(2))),
      Number((max + padding).toFixed(2)),
    ];
  }, [chartData]);

  return (
    <section
      aria-label="Real-time distance graph"
      className="iot-card rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-wide text-white sm:text-xl">
            Ultrasonic Distance – Live Monitoring
          </h2>
          <p className="mt-1 text-xs text-[#8A9A90]">
            Latest {chartData.length} valid readings from ThingSpeak channel{' '}
            <span className="font-mono text-white">{THINGSPEAK_CONFIG.channelId}</span>
            {averageDistanceCm !== null && (
              <>
                <span className="mx-2 text-[#24362B]" aria-hidden="true">·</span>
                <span>
                  Window average{' '}
                  <span className="font-mono tabular-nums text-[#00C978]">
                    {averageDistanceCm.toFixed(2)} cm
                  </span>
                </span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAverageLine((prev) => !prev)}
          disabled={averageDistanceCm === null}
          className={`inline-flex min-h-[34px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF88] disabled:cursor-not-allowed disabled:opacity-50 ${
            showAverageLine
              ? 'border-[#00FF88]/40 bg-[#00FF88]/10 text-[#00FF88]'
              : 'border-[#24362B] bg-[#0B100D] text-[#8A9A90] hover:text-white'
          }`}
          aria-pressed={showAverageLine}
        >
          <span
            className={`inline-block h-0.5 w-3 ${
              showAverageLine ? 'bg-[#00C978]' : 'bg-[#8A9A90]'
            }`}
            aria-hidden="true"
          />
          <span>Average Line</span>
        </button>
      </div>

      {/* Chart viewport */}
      <div className="mt-5 h-[320px] w-full rounded-lg border border-[#24362B] bg-[#101512] p-3 sm:h-[360px] sm:p-4">
        {isLoading ? (
          <div className="flex h-full flex-col justify-between py-4">
            <div className="iot-skeleton h-2 w-full rounded opacity-40" />
            <div className="iot-skeleton h-24 w-full rounded opacity-50" />
            <div className="iot-skeleton h-2 w-full rounded opacity-40" />
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <TrendingUp className="h-8 w-8 text-[#24362B]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-white">No valid distance readings yet</p>
            <p className="mt-1 max-w-sm text-xs text-[#8A9A90]">
              When ThingSpeak receives valid numeric distance samples on field1, the live curve will
              render here automatically.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="distanceAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00FF88" stopOpacity={0.32} />
                  <stop offset="55%" stopColor="#00C978" stopOpacity={0.1} />
                  <stop offset="100%" stopColor="#00FF88" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#24362B"
                strokeDasharray="3 4"
                vertical={false}
                strokeOpacity={0.75}
              />

              <XAxis
                dataKey="timeLabel"
                tick={{ fill: '#8A9A90', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#24362B' }}
                minTickGap={28}
                tickFormatter={(value: string) => value.slice(0, 5)}
              />

              <YAxis
                domain={yDomain}
                tick={{ fill: '#8A9A90', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickLine={false}
                axisLine={false}
                width={58}
                tickFormatter={(value: number) => `${value.toFixed(1)}`}
              />

              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: '#00FF88', strokeWidth: 1, strokeDasharray: '4 4', strokeOpacity: 0.6 }}
              />

              {showAverageLine && averageDistanceCm !== null && (
                <ReferenceLine
                  y={averageDistanceCm}
                  stroke="#00C978"
                  strokeDasharray="5 5"
                  strokeOpacity={0.7}
                  label={{
                    value: `Avg ${averageDistanceCm.toFixed(2)} cm`,
                    position: 'insideTopRight',
                    fill: '#00C978',
                    fontSize: 11,
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                />
              )}

              <Area
                type="monotone"
                dataKey="distanceCm"
                name="Distance (cm)"
                stroke="#00FF88"
                strokeWidth={2.2}
                fill="url(#distanceAreaGradient)"
                dot={chartData.length <= 15 ? { r: 3, fill: '#080B0A', stroke: '#00FF88', strokeWidth: 1.8 } : false}
                activeDot={{
                  r: 5,
                  fill: '#00FF88',
                  stroke: '#080B0A',
                  strokeWidth: 2,
                }}
                isAnimationActive={true}
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
