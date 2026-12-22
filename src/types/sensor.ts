export interface ThingSpeakChannel {
  id: number;
  name: string;
  description?: string;
  latitude?: string;
  longitude?: string;
  field1?: string;
  created_at: string;
  updated_at: string;
  last_entry_id: number | null;
}

export interface ThingSpeakFeed {
  created_at: string;
  entry_id: number;
  field1: string | null | undefined;
}

export interface ThingSpeakResponse {
  channel: ThingSpeakChannel;
  feeds: ThingSpeakFeed[];
}

export type ReadingStatus = 'Valid' | 'Invalid' | 'Missing';

export interface SensorReading {
  entryId: number;
  createdAtIso: string;
  timestampMs: number;
  dateLabel: string;
  timeLabel: string;
  shortTimeLabel: string;
  rawValue: string | null;
  distanceCm: number | null;
  status: ReadingStatus;
}

export interface SensorStats {
  totalCount: number;
  validCount: number;
  invalidCount: number;
  latestReading: SensorReading | null;
  latestValidReading: SensorReading | null;
  previousValidReading: SensorReading | null;
  currentDistanceCm: number | null;
  deltaFromPreviousCm: number | null;
  minReading: SensorReading | null;
  maxReading: SensorReading | null;
  averageDistanceCm: number | null;
  rangeCm: number | null;
}

export type ApiConnectionState = 'connecting' | 'connected' | 'error';

export type GaugeScaleMode = 'auto' | number;
