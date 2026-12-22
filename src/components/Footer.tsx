import { THINGSPEAK_CONFIG } from '../config/thingspeak';

export function Footer() {
  return (
    <footer className="mt-10 border-t border-[#24362B] bg-[#080B0A]">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-6 text-xs text-[#8A9A90] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-display font-semibold tracking-wider text-white">
            SMART <span className="text-[#00FF88]">IOT</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>Smart Ultrasonic Distance Monitoring System</span>
          <span aria-hidden="true">·</span>
          <span>
            Channel <span className="font-mono text-white/80">{THINGSPEAK_CONFIG.channelId}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>ESP32 + HC-SR04 via ThingSpeak Cloud</span>
        </div>

        <div className="text-[#8A9A90]/90">
          Demo uses a client-side read-only key; use a backend proxy with environment variables in
          production.
        </div>
      </div>
    </footer>
  );
}
