import { buildThingSpeakFeedsUrl, THINGSPEAK_CONFIG } from '../config/thingspeak';
import type { ThingSpeakResponse } from '../types/sensor';

export class ThingSpeakApiError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'ThingSpeakApiError';
    this.statusCode = statusCode;
  }
}

export interface FetchFeedsOptions {
  results?: number;
  signal?: AbortSignal;
}

/**
 * Fetches live sensor readings from the configured ThingSpeak channel via the Fetch API.
 * Validates response payload structure and handles network/timeout failures gracefully.
 */
export async function fetchThingSpeakFeeds(
  options: FetchFeedsOptions = {},
): Promise<ThingSpeakResponse> {
  const { results = THINGSPEAK_CONFIG.resultsCount, signal } = options;
  const endpoint = buildThingSpeakFeedsUrl(results);

  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => {
    timeoutController.abort();
  }, THINGSPEAK_CONFIG.requestTimeoutMs);

  const onExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DOMException('Request aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      throw new ThingSpeakApiError(
        `ThingSpeak returned HTTP ${response.status} (${response.statusText || 'Request failed'}).`,
        response.status,
      );
    }

    const payload: unknown = await response.json();

    if (!payload || typeof payload !== 'object') {
      throw new ThingSpeakApiError('Received an empty or invalid JSON response from ThingSpeak.');
    }

    const typed = payload as Partial<ThingSpeakResponse>;

    if (!typed.channel || typeof typed.channel.id !== 'number') {
      throw new ThingSpeakApiError('ThingSpeak response is missing channel metadata.');
    }

    if (!Array.isArray(typed.feeds)) {
      throw new ThingSpeakApiError('ThingSpeak response is missing the feeds array.');
    }

    return {
      channel: typed.channel,
      feeds: typed.feeds,
    };
  } catch (error) {
    if (error instanceof ThingSpeakApiError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      if (signal?.aborted) {
        throw error;
      }
      throw new ThingSpeakApiError(
        `ThingSpeak request timed out after ${THINGSPEAK_CONFIG.requestTimeoutMs / 1000} seconds.`,
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : 'Unable to reach ThingSpeak Cloud. Check network connectivity.';
    throw new ThingSpeakApiError(message);
  } finally {
    window.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
