import { ArrowDownRight, ArrowUpRight, Minus, Activity, ArrowDown, ArrowUp, Sigma } from 'lucide-react';
import { THINGSPEAK_CONFIG } from '../config/thingspeak';
import type { SensorStats } from '../types/sensor';
import { AnimatedNumber } from './AnimatedNumber';

interface StatsCardsProps {
  stats: SensorStats;
  isLoading: boolean;
}

function CardSkeleton({ featured = false }: { featured?: boolean }) {
  return (
    <div className={`rounded-xl p-5 sm:p-6 ${featured ? 'iot-card-featured' : 'iot-card'}`}>
      <div className="iot-skeleton h-3.5 w-32 rounded" />
      <div className="mt-4 flex items-baseline gap-2">
        <div className="iot-skeleton h-10 w-28 rounded" />
        <div className="iot-skeleton h-4 w-8 rounded" />
      </div>
      <div className="mt-4 iot-skeleton h-3 w-40 rounded" />
    </div>
  );
}

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  if (isLoading) {
    return (
      <section aria-label="Sensor statistics loading" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CardSkeleton featured />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </section>
    );
  }

  const delta = stats.deltaFromPreviousCm;
  const hasDelta = delta !== null && Number.isFinite(delta);
  const absDelta = hasDelta ? Math.abs(delta) : 0;

  return (
    <section
      aria-label="Sensor distance statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Current Distance (Featured neon accent) */}
      <article className="iot-card-featured rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00FF88]">
            Current Distance
          </h3>
          <Activity className="h-4 w-4 text-[#00FF88]" aria-hidden="true" />
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          <AnimatedNumber
            value={stats.currentDistanceCm}
            decimals={2}
            className="font-mono text-4xl font-bold tracking-tight text-white sm:text-[2.6rem] leading-none"
          />
          <span className="font-mono text-sm font-medium text-[#00C978]">
            {THINGSPEAK_CONFIG.unit}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#8A9A90]">
          {hasDelta ? (
            <span
              className={`inline-flex items-center gap-0.5 font-mono tabular-nums ${
                Math.abs(delta) < 0.01
                  ? 'text-[#8A9A90]'
                  : delta > 0
                    ? 'text-[#00FF88]'
                    : 'text-[#00C978]'
              }`}
            >
              {Math.abs(delta) < 0.01 ? (
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              ) : delta > 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {delta >= 0 ? '+' : '-'}
              {absDelta.toFixed(2)} cm
            </span>
          ) : (
            <span>Latest reading</span>
          )}
          {stats.latestValidReading && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Entry #{stats.latestValidReading.entryId}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {stats.latestValidReading.timeLabel}
              </span>
            </>
          )}
        </div>
      </article>

      {/* Card 2: Minimum Distance */}
      <article className="iot-card rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A9A90]">
            Minimum Distance
          </h3>
          <ArrowDown className="h-4 w-4 text-[#00C978]" aria-hidden="true" />
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          <AnimatedNumber
            value={stats.minReading?.distanceCm ?? null}
            decimals={2}
            className="font-mono text-3xl font-bold tracking-tight text-white sm:text-4xl leading-none"
          />
          <span className="font-mono text-sm font-medium text-[#8A9A90]">
            {THINGSPEAK_CONFIG.unit}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-[#8A9A90]">
          {stats.minReading ? (
            <>
              <span>Lowest in window</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-white/80">
                {stats.minReading.timeLabel}
              </span>
            </>
          ) : (
            <span>No valid readings</span>
          )}
        </div>
      </article>

      {/* Card 3: Maximum Distance */}
      <article className="iot-card rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A9A90]">
            Maximum Distance
          </h3>
          <ArrowUp className="h-4 w-4 text-[#00C978]" aria-hidden="true" />
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          <AnimatedNumber
            value={stats.maxReading?.distanceCm ?? null}
            decimals={2}
            className="font-mono text-3xl font-bold tracking-tight text-white sm:text-4xl leading-none"
          />
          <span className="font-mono text-sm font-medium text-[#8A9A90]">
            {THINGSPEAK_CONFIG.unit}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-[#8A9A90]">
          {stats.maxReading ? (
            <>
              <span>Highest in window</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-white/80">
                {stats.maxReading.timeLabel}
              </span>
            </>
          ) : (
            <span>No valid readings</span>
          )}
        </div>
      </article>

      {/* Card 4: Average Distance */}
      <article className="iot-card rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A9A90]">
            Average Distance
          </h3>
          <Sigma className="h-4 w-4 text-[#00C978]" aria-hidden="true" />
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          <AnimatedNumber
            value={stats.averageDistanceCm}
            decimals={2}
            className="font-mono text-3xl font-bold tracking-tight text-white sm:text-4xl leading-none"
          />
          <span className="font-mono text-sm font-medium text-[#8A9A90]">
            {THINGSPEAK_CONFIG.unit}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-[#8A9A90]">
          {stats.validCount > 0 ? (
            <>
              <span className="font-mono tabular-nums text-white/80">
                {stats.validCount} samples
              </span>
              {stats.rangeCm !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Spread {stats.rangeCm.toFixed(2)} cm
                  </span>
                </>
              )}
            </>
          ) : (
            <span>No valid readings</span>
          )}
        </div>
      </article>
    </section>
  );
}
