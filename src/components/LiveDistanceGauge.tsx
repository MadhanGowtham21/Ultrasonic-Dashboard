import { THINGSPEAK_CONFIG } from '../config/thingspeak';
import type { GaugeScaleMode, SensorStats } from '../types/sensor';
import { AnimatedNumber } from './AnimatedNumber';

interface LiveDistanceGaugeProps {
  stats: SensorStats;
  scaleMode: GaugeScaleMode;
  resolvedScaleMax: number;
  onScaleModeChange: (mode: GaugeScaleMode) => void;
  isLoading: boolean;
}

const SIZE = 264;
const CENTER = SIZE / 2;
const RADIUS = 104;
const STROKE_WIDTH = 14;
const START_ANGLE = 135; // bottom-left
const SWEEP_ANGLE = 270; // 270° radial gauge sweep
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_LENGTH = (SWEEP_ANGLE / 360) * CIRCUMFERENCE;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function LiveDistanceGauge({
  stats,
  scaleMode,
  resolvedScaleMax,
  onScaleModeChange,
  isLoading,
}: LiveDistanceGaugeProps) {
  const value = stats.currentDistanceCm;
  const clampedRatio =
    value !== null && resolvedScaleMax > 0
      ? Math.max(0, Math.min(1, value / resolvedScaleMax))
      : 0;
  const isOverflowingScale = value !== null && value > resolvedScaleMax;

  const trackPath = describeArc(CENTER, CENTER, RADIUS, START_ANGLE, START_ANGLE + SWEEP_ANGLE);
  const dashOffset = ARC_LENGTH * (1 - clampedRatio);

  // Subtle radial tick marks around the inside of the ring
  const tickCount = 24;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const ratio = i / tickCount;
    const angle = START_ANGLE + ratio * SWEEP_ANGLE;
    const isMajor = i % 6 === 0;
    const outer = polarToCartesian(CENTER, CENTER, RADIUS - 14, angle);
    const inner = polarToCartesian(CENTER, CENTER, RADIUS - (isMajor ? 22 : 18), angle);
    return {
      key: i,
      x1: inner.x,
      y1: inner.y,
      x2: outer.x,
      y2: outer.y,
      isMajor,
      isActive: ratio <= clampedRatio && value !== null,
    };
  });

  const scaleOptions: { label: string; value: GaugeScaleMode }[] = [
    { label: 'Auto', value: 'auto' },
    ...THINGSPEAK_CONFIG.gaugeScalePresets.map((preset) => ({
      label: `${preset} cm`,
      value: preset as GaugeScaleMode,
    })),
  ];

  const percentDisplay = value !== null && resolvedScaleMax > 0 ? (value / resolvedScaleMax) * 100 : null;

  return (
    <section
      aria-label="Live distance circular gauge"
      className="iot-card rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Header & scale control (top on mobile, right column on desktop) */}
        <div className="flex flex-col items-center justify-center lg:w-[340px] lg:shrink-0">
          <div className="relative flex h-[264px] w-[264px] items-center justify-center">
            {isLoading ? (
              <div className="flex h-[220px] w-[220px] flex-col items-center justify-center rounded-full border-8 border-[#1A241E]">
                <div className="iot-skeleton h-9 w-24 rounded" />
                <div className="mt-2 iot-skeleton h-3 w-28 rounded" />
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                className="h-full w-full"
                role="img"
                aria-label={
                  value !== null
                    ? `Current distance gauge showing ${value.toFixed(2)} centimeters on a 0 to ${resolvedScaleMax} centimeter display scale`
                    : 'Current distance gauge waiting for valid sensor reading'
                }
              >
                <defs>
                  <linearGradient id="gaugeNeonGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#00C978" />
                    <stop offset="100%" stopColor="#00FF88" />
                  </linearGradient>
                </defs>

                {/* Subtle outer calibration ring */}
                <circle
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS + 14}
                  fill="none"
                  stroke="#24362B"
                  strokeWidth="1"
                  strokeOpacity="0.6"
                  strokeDasharray="2 6"
                />

                {/* Tick marks */}
                {ticks.map((t) => (
                  <line
                    key={t.key}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    stroke={t.isActive ? '#00FF88' : '#2E4436'}
                    strokeWidth={t.isMajor ? 2 : 1.2}
                    strokeLinecap="round"
                    strokeOpacity={t.isActive ? 0.85 : t.isMajor ? 0.85 : 0.45}
                  />
                ))}

                {/* Background track arc */}
                <path
                  d={trackPath}
                  fill="none"
                  stroke="#1C2820"
                  strokeWidth={STROKE_WIDTH}
                  strokeLinecap="round"
                />

                {/* Active neon green progress arc */}
                <path
                  d={trackPath}
                  fill="none"
                  stroke="url(#gaugeNeonGradient)"
                  strokeWidth={STROKE_WIDTH}
                  strokeLinecap="round"
                  strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
                  strokeDashoffset={dashOffset}
                  className="gauge-arc-glow transition-[stroke-dashoffset] duration-700 ease-out"
                />

                {/* Scale endpoint labels */}
                <text
                  x="48"
                  y="236"
                  className="fill-[#8A9A90] font-mono text-[11px]"
                  textAnchor="middle"
                >
                  0
                </text>
                <text
                  x="216"
                  y="236"
                  className="fill-[#8A9A90] font-mono text-[11px]"
                  textAnchor="middle"
                >
                  {resolvedScaleMax}
                </text>
              </svg>
            )}

            {/* Center numeric readout */}
            {!isLoading && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00FF88]">
                  Live Sensor Reading
                </span>
                <div className="mt-2 flex items-baseline justify-center gap-1.5">
                  <AnimatedNumber
                    value={value}
                    decimals={2}
                    className="font-mono text-4xl font-bold tracking-tight text-white sm:text-[2.75rem] leading-none"
                  />
                  <span className="font-mono text-sm font-medium text-[#00C978]">
                    {THINGSPEAK_CONFIG.unit}
                  </span>
                </div>
                <span className="mt-2 font-mono text-[11px] tabular-nums text-[#8A9A90]">
                  {percentDisplay !== null
                    ? `${Math.min(percentDisplay, 999).toFixed(0)}% of ${resolvedScaleMax} cm scale`
                    : 'Awaiting valid sample'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right telemetry context and configurable visualization scale */}
        <div className="flex-1 lg:border-l lg:border-[#24362B] lg:pl-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-wide text-white">
                Distance Gauge Visualization
              </h2>
              <p className="mt-1 text-sm text-[#8A9A90] max-w-xl">
                Radial display synced to the latest valid ThingSpeak{' '}
                <span className="font-mono text-white">{THINGSPEAK_CONFIG.fieldKey}</span>{' '}
                reading. Adjust the display scale below without altering stored sensor values.
              </p>
            </div>
          </div>

          {/* Configurable Visualization Scale segmented control */}
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#8A9A90]">
                Visualization Scale (display ceiling only)
              </span>
              <span className="font-mono text-xs tabular-nums text-[#00C978]">
                0 – {resolvedScaleMax} cm
                {scaleMode === 'auto' ? ' (auto-fitted)' : ''}
              </span>
            </div>

            <div
              className="mt-2.5 inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#24362B] bg-[#0B100D] p-1"
              role="group"
              aria-label="Gauge visualization scale"
            >
              {scaleOptions.map((option) => {
                const isActive = scaleMode === option.value;
                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    onClick={() => onScaleModeChange(option.value)}
                    className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF88] ${
                      isActive
                        ? 'bg-[#00FF88] text-[#080B0A] font-semibold'
                        : 'text-[#8A9A90] hover:bg-[#151D18] hover:text-white'
                    }`}
                    aria-pressed={isActive}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {isOverflowingScale && (
              <p className="mt-2 text-xs text-[#FFB3B3]">
                Current reading ({value?.toFixed(2)} cm) exceeds the selected {resolvedScaleMax} cm
                display scale. Switch to Auto or choose a larger scale to see the full position.
              </p>
            )}
          </div>

          {/* Clean hairline-divided reading metadata row */}
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#24362B] pt-5 sm:grid-cols-4">
            <div>
              <dt className="text-[11px] font-medium text-[#8A9A90]">Latest Entry ID</dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                {stats.latestValidReading ? `#${stats.latestValidReading.entryId}` : '--'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#8A9A90]">Recorded Time</dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                {stats.latestValidReading ? stats.latestValidReading.timeLabel : '--'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#8A9A90]">Window Spread</dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                {stats.rangeCm !== null ? `${stats.rangeCm.toFixed(2)} cm` : '--'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[#8A9A90]">Active Field</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[#00FF88]">
                {THINGSPEAK_CONFIG.fieldKey} ({THINGSPEAK_CONFIG.unit})
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
