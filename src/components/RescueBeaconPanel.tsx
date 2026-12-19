import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Flashlight,
  LocateFixed,
  MessageSquare,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { WeatherConditions } from '../types/emergency';
import { calculateWindChillF } from '../utils/weather';

interface RescueBeaconPanelProps {
  weather: WeatherConditions;
}

// Morse sequence for S-O-S (in ms): [on, off] pairs
const SOS_PATTERN: Array<{ on: boolean; ms: number }> = [
  { on: true, ms: 220 },
  { on: false, ms: 180 },
  { on: true, ms: 220 },
  { on: false, ms: 180 },
  { on: true, ms: 220 },
  { on: false, ms: 380 },
  { on: true, ms: 620 },
  { on: false, ms: 180 },
  { on: true, ms: 620 },
  { on: false, ms: 180 },
  { on: true, ms: 620 },
  { on: false, ms: 380 },
  { on: true, ms: 220 },
  { on: false, ms: 180 },
  { on: true, ms: 220 },
  { on: false, ms: 180 },
  { on: true, ms: 220 },
  { on: false, ms: 950 },
];

export function RescueBeaconPanel({ weather }: RescueBeaconPanelProps) {
  const [whistleActive, setWhistleActive] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const [sosLit, setSosLit] = useState(false);

  const [locationText, setLocationText] = useState('Pinecrest Ave near Mile 2');
  const [people, setPeople] = useState('2');
  const [issue, setIssue] = useState('Stranded vehicle');
  const [geoStatus, setGeoStatus] = useState('');
  const [copied, setCopied] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const whistleTimerRef = useRef<number | null>(null);

  const stopWhistle = () => {
    if (whistleTimerRef.current !== null) {
      window.clearTimeout(whistleTimerRef.current);
      whistleTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setWhistleActive(false);
  };

  const playThreeBlastWhistle = () => {
    if (whistleActive) {
      stopWhistle();
      return;
    }
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtor();
      audioCtxRef.current = ctx;
      setWhistleActive(true);

      const start = ctx.currentTime + 0.04;
      const blastDuration = 0.42;
      const gap = 0.28;

      for (let i = 0; i < 3; i++) {
        const t0 = start + i * (blastDuration + gap);
        const t1 = t0 + blastDuration;

        // Dual-tone pea-whistle frequency pair for high snow/wind penetration
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(2950, t0);
        osc2.frequency.setValueAtTime(3220, t0);

        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.03);
        gain.gain.setValueAtTime(0.16, t1 - 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t1);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t1 + 0.02);
        osc2.stop(t1 + 0.02);
      }

      whistleTimerRef.current = window.setTimeout(() => {
        stopWhistle();
      }, 2400);
    } catch {
      stopWhistle();
    }
  };

  useEffect(() => {
    if (!sosActive) {
      setSosLit(false);
      return;
    }

    let cancelled = false;
    let idx = 0;
    let timerId: number;

    const step = () => {
      if (cancelled) return;
      const cur = SOS_PATTERN[idx];
      setSosLit(cur.on);
      idx = (idx + 1) % SOS_PATTERN.length;
      timerId = window.setTimeout(step, cur.ms);
    };
    step();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSosActive(false);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      window.removeEventListener('keydown', onKey);
    };
  }, [sosActive]);

  useEffect(() => {
    return () => stopWhistle();
  }, []);

  const windChillF = calculateWindChillF(weather.tempF, weather.windMph);
  const smsDraft = `EMERGENCY: ${people} ppl · ${issue} · Loc: ${locationText.trim() || 'Unknown'} · Windchill ${windChillF}°F. Need winter assist.`;

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus('Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus('Getting coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lon = pos.coords.longitude.toFixed(5);
        setLocationText(`${lat}, ${lon}`);
        setGeoStatus('Device GPS inserted.');
      },
      () => {
        setGeoStatus('Location denied — type a nearby cross street or mile marker.');
      },
      { timeout: 8000 }
    );
  };

  const handleCopySms = async () => {
    try {
      await navigator.clipboard.writeText(smsDraft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Stranded &amp; Low-Signal Rescue Toolkit
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Works fully offline in your browser when stranded in a snowbank, outage, or weak cell coverage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={playThreeBlastWhistle}
              className={`inline-flex h-10 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                whistleActive
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
              }`}
            >
              {whistleActive ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
              {whistleActive ? 'Stop Whistle' : '3-Blast Whistle'}
            </button>
            <button
              type="button"
              onClick={() => setSosActive(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#D9531E] bg-white px-3.5 text-xs font-semibold text-[#D9531E] hover:bg-[#FFF7ED] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flashlight className="h-4 w-4" />
              Visual SOS Beacon
            </button>
          </div>
        </div>

        {/* One-tap low-bandwidth SMS composer */}
        <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
              <MessageSquare className="h-3.5 w-3.5 text-[#0369A1]" />
              Low-Bandwidth SMS Distress Message
            </span>
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              Use my GPS
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <input
                type="text"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                aria-label="Current landmark or GPS coordinates"
                placeholder="Cross street, mile marker, or GPS"
                className="h-9 w-full rounded-md border border-[#CBD5E1] px-3 text-xs text-[#0F172A]"
              />
            </div>
            <div className="sm:col-span-4">
              <select
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                aria-label="Emergency situation"
                className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A]"
              >
                <option value="Stranded vehicle">Stranded vehicle</option>
                <option value="No heat / outage">No heat / outage</option>
                <option value="Medical emergency">Medical emergency</option>
                <option value="Blocked / snowbound">Blocked / snowbound</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <input
                type="number"
                min={1}
                max={20}
                value={people}
                onChange={(e) => setPeople(e.target.value)}
                aria-label="Number of people"
                className="h-9 w-full rounded-md border border-[#CBD5E1] px-3 font-mono text-xs tabular-nums text-[#0F172A]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
            <p className="font-mono text-xs text-[#0F172A] break-words flex-1">
              {smsDraft}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                {smsDraft.length} chars
              </span>
              <button
                type="button"
                onClick={handleCopySms}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5 text-[#475569]" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={`sms:911?&body=${encodeURIComponent(smsDraft)}`}
                className="inline-flex h-8 items-center rounded-md bg-[#D9531E] px-3 text-xs font-semibold text-white hover:bg-[#BF4616] whitespace-nowrap shrink-0"
              >
                Open SMS
              </a>
            </div>
          </div>

          {geoStatus && <p className="text-[11px] text-[#64748B]">{geoStatus}</p>}
          <p className="text-[11px] text-[#64748B]">
            Note: 3-blast whistle plays a piercing rescue tone (3 short blasts = international distress). Visual SOS pulses Morse code (··· ——— ···) on full screen; press Escape or tap Exit to stop.
          </p>
        </div>
      </section>

      {/* Full-screen opt-in SOS Morse beacon */}
      {sosActive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visual SOS Morse Code Beacon"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 transition-colors duration-75 ${
            sosLit ? 'bg-[#FFFFFF] text-[#0F172A]' : 'bg-[#0F172A] text-[#FFFFFF]'
          }`}
        >
          <div className="text-center space-y-4">
            <div className="font-mono text-6xl sm:text-8xl font-bold tracking-[0.2em]">
              SOS
            </div>
            <div className="font-mono text-lg sm:text-2xl tracking-[0.25em] opacity-80">
              · · · &nbsp; — — — &nbsp; · · ·
            </div>
            <p className="text-sm opacity-80 max-w-sm mx-auto">
              Hold screen facing open road or rescuers. Sending Morse distress signal.
            </p>
            <button
              type="button"
              onClick={() => setSosActive(false)}
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-md border-2 border-current px-6 text-sm font-semibold cursor-pointer"
            >
              <X className="h-4 w-4" />
              Exit SOS Beacon (Esc)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
