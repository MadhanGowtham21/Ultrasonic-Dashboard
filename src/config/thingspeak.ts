/**
 * Centralized ThingSpeak IoT Cloud configuration.
 *
 * Security note: For this demonstration dashboard, the read-only API key is
 * configured directly on the client. For production deployments, route calls
 * through a backend proxy and store credentials in server environment variables.
 */

export const THINGSPEAK_CONFIG = {
  baseUrl: 'https://api.thingspeak.com',
  channelId: 3626712,
  readApiKey: '5QIMFTNMJ51FIP7G',
  fieldKey: 'field1' as const,
  fieldLabel: 'Distance',
  unit: 'cm',
  resultsCount: 30,
  refreshIntervalMs: 15000,
  requestTimeoutMs: 10000,
  /**
   * Configurable visualization scale options for the circular gauge.
   * These represent display scales only — not a hardcoded hardware limit.
   */
  gaugeScalePresets: [100, 150, 200, 400] as const,
  defaultGaugeScaleMode: 'auto' as const,
} as const;

export function buildThingSpeakFeedsUrl(results: number = THINGSPEAK_CONFIG.resultsCount): string {
  const params = new URLSearchParams({
    api_key: THINGSPEAK_CONFIG.readApiKey,
    results: String(results),
  });
  return `${THINGSPEAK_CONFIG.baseUrl}/channels/${THINGSPEAK_CONFIG.channelId}/feeds.json?${params.toString()}`;
}
