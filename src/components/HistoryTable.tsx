import { useMemo, useState } from 'react';
import { Download, RefreshCw, Database } from 'lucide-react';
import { THINGSPEAK_CONFIG } from '../config/thingspeak';
import type { SensorReading } from '../types/sensor';
import { exportReadingsToCsv } from '../utils/sensorData';

interface HistoryTableProps {
  readings: SensorReading[];
  isLoading: boolean;
  isRefreshing: boolean;
  onManualRefresh: () => void;
}

type StatusFilter = 'all' | 'valid' | 'flagged';

export function HistoryTable({
  readings,
  isLoading,
  isRefreshing,
  onManualRefresh,
}: HistoryTableProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Latest reading appears first
  const newestFirst = useMemo(() => [...readings].reverse(), [readings]);

  const invalidOrMissingCount = useMemo(
    () => newestFirst.filter((r) => r.status !== 'Valid').length,
    [newestFirst],
  );

  const visibleRows = useMemo(() => {
    if (statusFilter === 'valid') {
      return newestFirst.filter((r) => r.status === 'Valid');
    }
    if (statusFilter === 'flagged') {
      return newestFirst.filter((r) => r.status !== 'Valid');
    }
    return newestFirst;
  }, [newestFirst, statusFilter]);

  const handleDownloadCsv = () => {
    if (readings.length === 0) return;
    exportReadingsToCsv(readings, THINGSPEAK_CONFIG.channelId);
  };

  return (
    <section
      aria-label="Sensor data history table"
      className="iot-card overflow-hidden rounded-xl"
    >
      {/* Table toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#24362B] px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-wide text-white sm:text-xl">
            Sensor Data History
          </h2>
          <p className="mt-0.5 text-xs text-[#8A9A90]">
            Latest {readings.length} ThingSpeak readings ordered newest first
            {invalidOrMissingCount > 0 && (
              <>
                <span className="mx-2 text-[#24362B]" aria-hidden="true">·</span>
                <span className="text-[#FFB3B3]">{invalidOrMissingCount} invalid or missing</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive status filter tabs */}
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-[#24362B] bg-[#0B100D] p-1"
            role="group"
            aria-label="Filter history rows by status"
          >
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'valid', label: 'Valid' },
                { key: 'flagged', label: 'Invalid' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF88] ${
                    active
                      ? 'bg-[#1A261F] text-[#00FF88]'
                      : 'text-[#8A9A90] hover:text-white'
                  }`}
                  aria-pressed={active}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#24362B] bg-[#101512] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[#00FF88]/40 hover:text-[#00FF88] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF88] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={readings.length === 0}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#00FF88]/40 bg-[#00FF88]/10 px-3.5 py-2 text-xs font-semibold text-[#00FF88] transition-colors hover:border-[#00FF88] hover:bg-[#00FF88]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF88] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Table container */}
      <div className="max-h-[460px] overflow-x-auto overflow-y-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead className="sticky top-0 z-10 border-b border-[#24362B] bg-[#101512] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A9A90]">
            <tr>
              <th scope="col" className="px-5 py-3 sm:px-6">
                Entry ID
              </th>
              <th scope="col" className="px-4 py-3">
                Date
              </th>
              <th scope="col" className="px-4 py-3">
                Time
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Distance (cm)
              </th>
              <th scope="col" className="px-5 py-3 text-right sm:px-6">
                Status
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#24362B]/70 text-sm">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx}>
                  <td className="px-5 py-3 sm:px-6">
                    <div className="iot-skeleton h-4 w-14 rounded" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="iot-skeleton h-4 w-24 rounded" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="iot-skeleton h-4 w-20 rounded" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="iot-skeleton ml-auto h-4 w-16 rounded" />
                  </td>
                  <td className="px-5 py-3 text-right sm:px-6">
                    <div className="iot-skeleton ml-auto h-4 w-12 rounded" />
                  </td>
                </tr>
              ))
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <Database className="mx-auto h-7 w-7 text-[#24362B]" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-medium text-white">
                    {readings.length === 0
                      ? 'No sensor records retrieved'
                      : 'No rows match the selected filter'}
                  </p>
                  <p className="mt-1 text-xs text-[#8A9A90]">
                    {readings.length === 0
                      ? 'Trigger a manual refresh or wait for the next 15-second sync.'
                      : 'Switch the status filter back to All to inspect every reading.'}
                  </p>
                </td>
              </tr>
            ) : (
              visibleRows.map((row, index) => {
                const isLatest = statusFilter === 'all' && index === 0;
                const isValid = row.status === 'Valid';
                return (
                  <tr
                    key={row.entryId}
                    className={`h-[44px] transition-colors hover:bg-[#1A241E] ${
                      isLatest ? 'bg-[#00FF88]/[0.04]' : ''
                    }`}
                  >
                    <td className="px-5 py-2.5 font-mono text-xs font-medium tabular-nums text-white sm:px-6">
                      #{row.entryId}
                      {isLatest && (
                        <span className="ml-2 text-[10px] font-sans font-semibold uppercase tracking-wider text-[#00FF88]">
                          Latest
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-[#8A9A90]">
                      {row.dateLabel}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-white/90">
                      {row.timeLabel}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-sm font-semibold tabular-nums text-white">
                      {row.distanceCm !== null ? row.distanceCm.toFixed(2) : '--'}
                    </td>
                    <td
                      className={`px-5 py-2.5 text-right text-xs font-medium sm:px-6 ${
                        isValid ? 'text-[#00FF88]' : 'text-[#FF4545]'
                      }`}
                    >
                      {row.status}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
