import { RefreshCw, Cloud, CloudOff } from 'lucide-react';
import type { ApiConnectionState } from '../types/sensor';
import { formatSyncTime } from '../utils/sensorData';

interface HeaderProps {
  connectionState: ApiConnectionState;
  isRefreshing: boolean;
  lastSuccessAt: Date | null;
  onManualRefresh: () => void;
}

export function Header({
  connectionState,
  isRefreshing,
  lastSuccessAt,
  onManualRefresh,
}: HeaderProps) {
  const isConnected = connectionState === 'connected';
  const isError = connectionState === 'error';

  return (
    <header className="sticky top-0 z-30 border-b border-[#24362B] bg-[#080B0A]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Brand logo and project title */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#00FF88]/40 bg-[#101512] shadow-[0_0_20px_-8px_rgba(0,255,136,0.5)]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 28 28" className="h-6 w-6 text-[#00FF88]" fill="none">
              <circle cx="7" cy="14" r="2.2" fill="currentColor" />
              <path
                d="M12.2 10.2a5.5 5.5 0 0 1 0 7.6"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M16.4 6.8a10.2 10.2 0 0 1 0 14.4"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeOpacity="0.8"
              />
              <path
                d="M20.6 3.8a14.8 14.8 0 0 1 0 20.4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold tracking-[0.14em] text-white leading-tight whitespace-nowrap">
              SMART <span className="text-[#00FF88]">IOT</span>
            </div>
            <div className="truncate text-xs text-[#8A9A90] tracking-wide">
              Ultrasonic Distance Monitoring
            </div>
          </div>
        </div>

        {/* Right: Live telemetry status, ThingSpeak connection, sync time, and manual refresh */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:flex-nowrap">
          {/* Live Monitoring pulse indicator */}
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
            <span className="relative flex h-2.5 w-2.5 items-center justify-center" aria-hidden="true">
              {isConnected && (
                <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#00FF88]" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isConnected
                    ? 'bg-[#00FF88]'
                    : isError
                      ? 'bg-[#FF4545]'
                      : 'bg-[#8A9A90]'
                }`}
              />
            </span>
            <span
              className={`font-medium tracking-wide ${
                isConnected
                  ? 'text-[#00FF88]'
                  : isError
                    ? 'text-[#FF4545]'
                    : 'text-[#8A9A90]'
              }`}
            >
              {isConnected
                ? 'Live Monitoring'
                : isError
                  ? 'Sync Error'
                  : 'Connecting'}
            </span>
          </div>

          <span className="hidden h-4 w-px bg-[#24362B] md:inline-block" aria-hidden="true" />

          {/* ThingSpeak Cloud status */}
          <div className="hidden items-center gap-1.5 text-[#8A9A90] whitespace-nowrap shrink-0 md:flex">
            {isError ? (
              <CloudOff className="h-3.5 w-3.5 text-[#FF4545]" aria-hidden="true" />
            ) : (
              <Cloud
                className={`h-3.5 w-3.5 ${isConnected ? 'text-[#00C978]' : 'text-[#8A9A90]'}`}
                aria-hidden="true"
              />
            )}
            <span>
              ThingSpeak:{' '}
              <span className={isConnected ? 'text-white font-medium' : isError ? 'text-[#FF4545] font-medium' : 'text-[#8A9A90]'}>
                {isConnected ? 'Connected' : isError ? 'Disconnected' : 'Pending'}
              </span>
            </span>
          </div>

          <span className="hidden h-4 w-px bg-[#24362B] lg:inline-block" aria-hidden="true" />

          {/* Last synchronization timestamp */}
          <div className="hidden items-center gap-1.5 text-[#8A9A90] whitespace-nowrap shrink-0 lg:flex">
            <span>Last sync</span>
            <span className="font-mono tabular-nums text-white">
              {formatSyncTime(lastSuccessAt)}
            </span>
          </div>

          {/* Manual Refresh action button */}
          <button
            type="button"
            onClick={onManualRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#00FF88]/40 bg-[#00FF88]/10 px-4 py-2 text-xs font-semibold text-[#00FF88] transition-colors duration-150 hover:border-[#00FF88] hover:bg-[#00FF88]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF88] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Refresh sensor data from ThingSpeak"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
