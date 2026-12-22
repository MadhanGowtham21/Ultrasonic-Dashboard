import { AlertTriangle, CheckCircle2, Cloud, Clock, Database, RefreshCw, XCircle } from 'lucide-react';
import { THINGSPEAK_CONFIG } from '../config/thingspeak';
import type { ApiConnectionState } from '../types/sensor';
import { formatSyncTime } from '../utils/sensorData';

interface CloudStatusStripProps {
  connectionState: ApiConnectionState;
  lastSuccessAt: Date | null;
  totalRecords: number;
  validRecords: number;
  secondsToNextRefresh: number;
  errorMessage: string | null;
  channelName: string | null;
  hasRetainedData: boolean;
}

export function CloudStatusStrip({
  connectionState,
  lastSuccessAt,
  totalRecords,
  validRecords,
  secondsToNextRefresh,
  errorMessage,
  channelName,
  hasRetainedData,
}: CloudStatusStripProps) {
  const isConnected = connectionState === 'connected';
  const isError = connectionState === 'error';

  const apiStatusLabel = isConnected ? 'Success' : isError ? 'Error' : 'Pending';

  return (
    <section
      aria-label="Cloud connectivity status"
      className="iot-card overflow-hidden rounded-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24362B] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8A9A90]">
            Cloud Connectivity Status
          </h2>
          {channelName && (
            <>
              <span className="text-[#24362B]" aria-hidden="true">·</span>
              <span className="text-xs text-[#8A9A90]">
                Channel <span className="font-mono text-white">{THINGSPEAK_CONFIG.channelId}</span> ({channelName})
              </span>
            </>
          )}
        </div>
        <div className="text-xs text-[#8A9A90]">
          ESP32 → HC-SR04 → Wi-Fi → ThingSpeak Cloud → Dashboard
        </div>
      </div>

      {/* Flat horizontal strip divided by hairline rules — avoids nested card boxes */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#24362B] sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {/* 1. Data Source */}
        <div className="px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A9A90]">
            <Cloud className="h-3.5 w-3.5 text-[#00C978]" aria-hidden="true" />
            <span>ESP32 Data Source</span>
          </div>
          <div className="mt-1.5 text-sm font-semibold text-white whitespace-nowrap">
            ThingSpeak Cloud
          </div>
        </div>

        {/* 2. Cloud Connection */}
        <div className="px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A9A90]">
            {isError ? (
              <XCircle className="h-3.5 w-3.5 text-[#FF4545]" aria-hidden="true" />
            ) : (
              <CheckCircle2
                className={`h-3.5 w-3.5 ${isConnected ? 'text-[#00FF88]' : 'text-[#8A9A90]'}`}
                aria-hidden="true"
              />
            )}
            <span>Cloud Connection</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
            {isConnected && (
              <span className="inline-block h-2 w-2 rounded-full bg-[#00FF88]" aria-hidden="true" />
            )}
            <span
              className={
                isConnected ? 'text-[#00FF88]' : isError ? 'text-[#FF4545]' : 'text-[#8A9A90]'
              }
            >
              {isConnected ? 'Connected' : isError ? 'Disconnected' : 'Connecting'}
            </span>
          </div>
        </div>

        {/* 3. Last Successful Update */}
        <div className="px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A9A90]">
            <Clock className="h-3.5 w-3.5 text-[#00C978]" aria-hidden="true" />
            <span>Last Successful Update</span>
          </div>
          <div className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-white whitespace-nowrap">
            {formatSyncTime(lastSuccessAt)}
          </div>
        </div>

        {/* 4. Total Retrieved Records */}
        <div className="px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A9A90]">
            <Database className="h-3.5 w-3.5 text-[#00C978]" aria-hidden="true" />
            <span>Retrieved Records</span>
          </div>
          <div className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-white whitespace-nowrap">
            {totalRecords}
            <span className="ml-1.5 text-xs font-normal text-[#8A9A90]">
              ({validRecords} valid)
            </span>
          </div>
        </div>

        {/* 5. Automatic Refresh */}
        <div className="px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A9A90]">
            <RefreshCw className="h-3.5 w-3.5 text-[#00C978]" aria-hidden="true" />
            <span>Automatic Refresh</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2 text-sm font-semibold text-white whitespace-nowrap">
            <span>{THINGSPEAK_CONFIG.refreshIntervalMs / 1000} Seconds</span>
            <span className="font-mono text-xs font-normal tabular-nums text-[#8A9A90]">
              in {secondsToNextRefresh}s
            </span>
          </div>
        </div>

        {/* 6. API Status */}
        <div className="px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A9A90]">
            <span>API Status</span>
          </div>
          <div
            className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${
              isConnected ? 'text-[#00FF88]' : isError ? 'text-[#FF4545]' : 'text-[#8A9A90]'
            }`}
          >
            {isConnected ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : isError ? (
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            ) : null}
            <span>{apiStatusLabel}</span>
          </div>
        </div>
      </div>

      {/* Explicit error message bar retaining last valid data */}
      {isError && errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[#FF4545]/30 bg-[#FF4545]/10 px-5 py-3 text-xs text-[#FFB3B3]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF4545]" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-[#FF4545]">ThingSpeak API error:</strong>{' '}
              {errorMessage}
              {hasRetainedData && lastSuccessAt && (
                <span className="text-[#FFD6D6]">
                  {' '}
                  Showing the last valid reading retrieved at {formatSyncTime(lastSuccessAt)}.
                </span>
              )}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
