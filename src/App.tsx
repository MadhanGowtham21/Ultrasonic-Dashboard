import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { THINGSPEAK_CONFIG } from './config/thingspeak';
import { fetchThingSpeakFeeds } from './services/thingspeakService';
import type { ApiConnectionState, GaugeScaleMode, SensorReading } from './types/sensor';
import {
  calculateSensorStats,
  computeAutoGaugeScale,
  processThingSpeakFeeds,
} from './utils/sensorData';
import { Header } from './components/Header';
import { CloudStatusStrip } from './components/CloudStatusStrip';
import { StatsCards } from './components/StatsCards';
import { LiveDistanceGauge } from './components/LiveDistanceGauge';
import { DistanceChart } from './components/DistanceChart';
import { HistoryTable } from './components/HistoryTable';
import { Footer } from './components/Footer';

const REFRESH_SECONDS = Math.floor(THINGSPEAK_CONFIG.refreshIntervalMs / 1000);

export default function App() {
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [channelName, setChannelName] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ApiConnectionState>('connecting');
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastSuccessAt, setLastSuccessAt] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [secondsToNextRefresh, setSecondsToNextRefresh] = useState<number>(REFRESH_SECONDS);
  const [gaugeScaleMode, setGaugeScaleMode] = useState<GaugeScaleMode>(
    THINGSPEAK_CONFIG.defaultGaugeScaleMode,
  );

  // Guard against overlapping requests and unmounted state updates
  const inFlightRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef<boolean>(true);

  const loadSensorData = useCallback(async () => {
    if (inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsRefreshing(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetchThingSpeakFeeds({
        results: THINGSPEAK_CONFIG.resultsCount,
        signal: controller.signal,
      });

      if (!mountedRef.current) return;

      const processed = processThingSpeakFeeds(response.feeds);
      setReadings(processed);
      setChannelName(response.channel.name || null);
      setLastSuccessAt(new Date());
      setConnectionState('connected');
      setErrorMessage(null);
      setSecondsToNextRefresh(REFRESH_SECONDS);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      if (!mountedRef.current) return;

      const message =
        error instanceof Error
          ? error.message
          : 'Failed to retrieve readings from ThingSpeak Cloud.';
      // Retain last successfully retrieved readings and timestamp on error
      setConnectionState('error');
      setErrorMessage(message);
      setSecondsToNextRefresh(REFRESH_SECONDS);
    } finally {
      inFlightRef.current = false;
      abortControllerRef.current = null;
      if (mountedRef.current) {
        setIsRefreshing(false);
        setIsInitialLoading(false);
      }
    }
  }, []);

  // Initial fetch + automatic 15-second polling + cleanup
  useEffect(() => {
    mountedRef.current = true;
    void loadSensorData();

    const pollIntervalId = window.setInterval(() => {
      void loadSensorData();
    }, THINGSPEAK_CONFIG.refreshIntervalMs);

    const countdownIntervalId = window.setInterval(() => {
      setSecondsToNextRefresh((prev) => (prev > 1 ? prev - 1 : REFRESH_SECONDS));
    }, 1000);

    return () => {
      mountedRef.current = false;
      window.clearInterval(pollIntervalId);
      window.clearInterval(countdownIntervalId);
      abortControllerRef.current?.abort();
    };
  }, [loadSensorData]);

  const handleManualRefresh = useCallback(() => {
    setSecondsToNextRefresh(REFRESH_SECONDS);
    void loadSensorData();
  }, [loadSensorData]);

  const stats = useMemo(() => calculateSensorStats(readings), [readings]);

  const resolvedScaleMax = useMemo(() => {
    if (gaugeScaleMode === 'auto') {
      return computeAutoGaugeScale(readings);
    }
    return gaugeScaleMode;
  }, [gaugeScaleMode, readings]);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#080B0A] text-white">
      {/* Subtle animated coordinate grid backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="iot-grid-bg iot-grid-drift absolute -inset-12 opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(0,255,136,0.08),transparent_42%),radial-gradient(circle_at_85%_20%,rgba(0,201,120,0.05),transparent_38%)]" />
      </div>

      {/* Dashboard shell */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* 1. Navigation Header */}
        <Header
          connectionState={connectionState}
          isRefreshing={isRefreshing}
          lastSuccessAt={lastSuccessAt}
          onManualRefresh={handleManualRefresh}
        />

        {/* Main Content Stack */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 iot-fade-in">
          {/* 2. Cloud Connection Status */}
          <CloudStatusStrip
            connectionState={connectionState}
            lastSuccessAt={lastSuccessAt}
            totalRecords={stats.totalCount}
            validRecords={stats.validCount}
            secondsToNextRefresh={secondsToNextRefresh}
            errorMessage={errorMessage}
            channelName={channelName}
            hasRetainedData={readings.length > 0}
          />

          {/* 3. Four Sensor Statistics Cards */}
          <StatsCards stats={stats} isLoading={isInitialLoading} />

          {/* 4. Large Live Distance Gauge */}
          <LiveDistanceGauge
            stats={stats}
            scaleMode={gaugeScaleMode}
            resolvedScaleMax={resolvedScaleMax}
            onScaleModeChange={setGaugeScaleMode}
            isLoading={isInitialLoading}
          />

          {/* 5. Real-Time Distance Graph */}
          <DistanceChart
            readings={readings}
            averageDistanceCm={stats.averageDistanceCm}
            isLoading={isInitialLoading}
          />

          {/* 6. Sensor Data History Table */}
          <HistoryTable
            readings={readings}
            isLoading={isInitialLoading}
            isRefreshing={isRefreshing}
            onManualRefresh={handleManualRefresh}
          />
        </main>

        {/* 7. System Information Footer */}
        <Footer />
      </div>
    </div>
  );
}
