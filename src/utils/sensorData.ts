import type { ReadingStatus, SensorReading, SensorStats, ThingSpeakFeed } from '../types/sensor';

/**
 * Safely parses ThingSpeak field1 distance string into a finite non-negative number.
 * Returns null for null, empty, non-numeric, NaN, Infinite, or negative values.
 */
export function parseDistanceValue(raw: string | null | undefined): {
  value: number | null;
  status: ReadingStatus;
} {
  if (raw === null || raw === undefined) {
    return { value: null, status: 'Missing' };
  }

  const trimmed = String(raw).trim();
  if (trimmed === '') {
    return { value: null, status: 'Missing' };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { value: null, status: 'Invalid' };
  }

  return { value: numeric, status: 'Valid' };
}

/**
 * Formats an ISO timestamp string into user-local date, full time, and compact chart time.
 */
export function formatTimestampParts(iso: string): {
  timestampMs: number;
  dateLabel: string;
  timeLabel: string;
  shortTimeLabel: string;
} {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return {
      timestampMs: 0,
      dateLabel: 'Invalid date',
      timeLabel: '--:--:--',
      shortTimeLabel: '--:--',
    };
  }

  const dateLabel = parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });

  const timeLabel = parsed.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const shortTimeLabel = parsed.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return {
    timestampMs: parsed.getTime(),
    dateLabel,
    timeLabel,
    shortTimeLabel,
  };
}

/**
 * Converts raw ThingSpeak feed entries into typed, chronologically sorted readings (oldest first).
 */
export function processThingSpeakFeeds(feeds: ThingSpeakFeed[]): SensorReading[] {
  const processed = feeds
    .filter((feed) => feed && typeof feed.entry_id === 'number')
    .map((feed): SensorReading => {
      const { value, status } = parseDistanceValue(feed.field1);
      const timeParts = formatTimestampParts(feed.created_at);

      return {
        entryId: feed.entry_id,
        createdAtIso: feed.created_at,
        timestampMs: timeParts.timestampMs,
        dateLabel: timeParts.dateLabel,
        timeLabel: timeParts.timeLabel,
        shortTimeLabel: timeParts.shortTimeLabel,
        rawValue: feed.field1 === null || feed.field1 === undefined ? null : String(feed.field1),
        distanceCm: value,
        status,
      };
    });

  processed.sort((a, b) => a.entryId - b.entryId);
  return processed;
}

/**
 * Calculates statistical metrics strictly from valid retrieved ThingSpeak readings.
 */
export function calculateSensorStats(readings: SensorReading[]): SensorStats {
  const totalCount = readings.length;
  const validReadings = readings.filter(
    (r): r is SensorReading & { distanceCm: number } => r.status === 'Valid' && r.distanceCm !== null,
  );
  const validCount = validReadings.length;
  const invalidCount = totalCount - validCount;

  const latestReading = totalCount > 0 ? readings[totalCount - 1] : null;
  const latestValidReading = validCount > 0 ? validReadings[validCount - 1] : null;
  const previousValidReading = validCount > 1 ? validReadings[validCount - 2] : null;

  if (validCount === 0) {
    return {
      totalCount,
      validCount,
      invalidCount,
      latestReading,
      latestValidReading: null,
      previousValidReading: null,
      currentDistanceCm: null,
      deltaFromPreviousCm: null,
      minReading: null,
      maxReading: null,
      averageDistanceCm: null,
      rangeCm: null,
    };
  }

  let minReading = validReadings[0];
  let maxReading = validReadings[0];
  let sum = 0;

  for (const reading of validReadings) {
    sum += reading.distanceCm;
    if (reading.distanceCm < minReading.distanceCm) {
      minReading = reading;
    }
    if (reading.distanceCm > maxReading.distanceCm) {
      maxReading = reading;
    }
  }

  const currentDistanceCm = latestValidReading!.distanceCm;
  const deltaFromPreviousCm = previousValidReading
    ? currentDistanceCm - previousValidReading.distanceCm
    : null;
  const averageDistanceCm = sum / validCount;
  const rangeCm = maxReading.distanceCm - minReading.distanceCm;

  return {
    totalCount,
    validCount,
    invalidCount,
    latestReading,
    latestValidReading,
    previousValidReading,
    currentDistanceCm,
    deltaFromPreviousCm,
    minReading,
    maxReading,
    averageDistanceCm,
    rangeCm,
  };
}

/**
 * Formats a distance value to two decimal places with safe fallback.
 */
export function formatDistance(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '--';
  }
  return value.toFixed(digits);
}

/**
 * Formats a Date object as local HH:MM:SS.
 */
export function formatSyncTime(date: Date | null): string {
  if (!date) return 'Never';
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Computes a clean, transparent visualization scale ceiling for the gauge
 * when the user selects "Auto" scale mode. Does not represent a sensor hardware max.
 */
export function computeAutoGaugeScale(readings: SensorReading[]): number {
  const validValues = readings
    .map((r) => r.distanceCm)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  if (validValues.length === 0) {
    return 100;
  }

  const maxObserved = Math.max(...validValues);
  if (maxObserved <= 0) {
    return 50;
  }

  const padded = maxObserved * 1.25;
  if (padded <= 50) return Math.ceil(padded / 10) * 10;
  if (padded <= 200) return Math.ceil(padded / 25) * 25;
  return Math.ceil(padded / 50) * 50;
}

function escapeCsvCell(value: string | number | null): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Downloads retrieved ThingSpeak sensor readings as a properly escaped CSV file,
 * ordered newest reading first to match the history table.
 */
export function exportReadingsToCsv(readings: SensorReading[], channelId: number): void {
  const newestFirst = [...readings].reverse();
  const header = ['Entry ID', 'Timestamp (ISO)', 'Date', 'Time', 'Distance (cm)', 'Raw Field1', 'Status'];

  const rows = newestFirst.map((r) =>
    [
      r.entryId,
      r.createdAtIso,
      r.dateLabel,
      r.timeLabel,
      r.distanceCm !== null ? r.distanceCm.toFixed(2) : '',
      r.rawValue ?? '',
      r.status,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  const csvContent = [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const timestampSlug = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ultrasonic-channel-${channelId}-${timestampSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
