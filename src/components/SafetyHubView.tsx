import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Printer,
  Radio,
  RotateCcw,
  ThermometerSnowflake,
} from 'lucide-react';
import { EMERGENCY_CONTACTS, RADIO_FREQUENCIES } from '../data/seedData';
import type { ChecklistItem, WeatherConditions } from '../types/emergency';
import {
  calculateWindChillF,
  fahrenheitToCelsius,
  getFrostbiteRisk,
  mphToKph,
} from '../utils/weather';
import { ResilientImage } from './ResilientImage';
import { RescueBeaconPanel } from './RescueBeaconPanel';

interface SafetyHubViewProps {
  checklist: ChecklistItem[];
  weather: WeatherConditions;
  onToggleChecklist: (id: string) => void;
  onResetChecklist: () => void;
}

const SYMPTOMS = [
  { id: 'shiver', label: 'Continuous shivering or cold hands/feet', level: 'mild' as const },
  { id: 'numb_pale', label: 'Numb, waxy, white, or grayish skin on fingers/ears/nose', level: 'frostbite' as const },
  { id: 'slurred', label: 'Slurred speech, clumsiness, or confusion', level: 'moderate' as const },
  { id: 'stopped_shiver', label: 'Shivering stopped, extreme drowsiness, or weak pulse', level: 'severe' as const },
];

export function SafetyHubView({
  checklist,
  weather,
  onToggleChecklist,
  onResetChecklist,
}: SafetyHubViewProps) {
  const [unit, setUnit] = useState<'F' | 'C'>('F');
  const [tempF, setTempF] = useState(weather.tempF);
  const [windMph, setWindMph] = useState(weather.windMph);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [activeGroup, setActiveGroup] = useState<'all' | ChecklistItem['group']>('all');

  const windChillF = calculateWindChillF(tempF, windMph);
  const risk = getFrostbiteRisk(windChillF);

  const displayTemp = (f: number) =>
    unit === 'F' ? `${Math.round(f)}°F` : `${Math.round(fahrenheitToCelsius(f))}°C`;
  const displayWind = (mph: number) =>
    unit === 'F' ? `${Math.round(mph)} mph` : `${Math.round(mphToKph(mph))} km/h`;

  const completedCount = checklist.filter((i) => i.checked).length;
  const pct = Math.round((completedCount / Math.max(1, checklist.length)) * 100);

  const groups: ChecklistItem['group'][] = [
    'Home Heating',
    'Power Outage Kit',
    'Vehicle Winter Bag',
    'Family Comms',
  ];

  const visibleChecklist = checklist.filter(
    (item) => activeGroup === 'all' || item.group === activeGroup
  );

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const triageAdvice = useMemo(() => {
    const hasSevere = selectedSymptoms.includes('stopped_shiver');
    const hasModerate = selectedSymptoms.includes('slurred');
    const hasFrostbite = selectedSymptoms.includes('numb_pale');
    const hasMild = selectedSymptoms.includes('shiver');

    if (hasSevere) {
      return {
        urgency: 'critical' as const,
        headline: 'Call 911 immediately — possible severe hypothermia',
        steps: [
          'Move the person gently to a warm shelter; avoid sudden jolts or vigorous rubbing.',
          'Remove wet clothing by cutting if needed and wrap the chest, neck, and head in dry blankets.',
          'Do not force hot drinks or place direct heating pads on arms/legs.',
          'If breathing stops, begin CPR and keep rescue operators on the line.',
        ],
      };
    }
    if (hasModerate) {
      return {
        urgency: 'critical' as const,
        headline: 'Seek urgent medical care — possible moderate hypothermia',
        steps: [
          'Call 911 or transport carefully to the nearest emergency room.',
          'Keep the person horizontal in dry insulation away from cold floors and wind.',
          'Focus gentle warmth on the core (chest, back, armpits) using warm dry layers.',
          'Monitor alertness closely and avoid alcohol or caffeine.',
        ],
      };
    }
    if (hasFrostbite) {
      return {
        urgency: 'warning' as const,
        headline: 'Warm carefully — suspected frostbite on exposed skin',
        steps: [
          'Get out of the wind immediately and protect the area from refreezing.',
          'Do not rub snow or massage numb skin, which damages frozen tissue.',
          'Use body heat or soak in warm (not hot, ~98–102°F) water for 20–30 minutes if medical help is delayed.',
          'Place clean gauze between affected toes or fingers and seek medical evaluation.',
        ],
      };
    }
    if (hasMild) {
      return {
        urgency: 'mild' as const,
        headline: 'Early cold stress — rewarm promptly indoors',
        steps: [
          'Step into a heated room or warming center and replace any damp socks or gloves.',
          'Drink a warm, sweet, non-alcoholic beverage and eat a small snack for energy.',
          'Layer dry wool or fleece insulation and keep head and neck covered.',
          'Reassess in 15 minutes; call 911 if shivering stops or speech becomes slurred.',
        ],
      };
    }
    return null;
  }, [selectedSymptoms]);

  return (
    <div className="space-y-6">
      {/* Header banner with preparedness kit photo */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#0369A1]">
                Preparedness &amp; Cold-Weather Triage
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Practical tools before, during, and after a winter storm.
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#475569]">
                Calculate frostbite exposure risk, check cold-exposure symptoms, track your
                household’s 72-hour readiness checklist, and print emergency radio frequencies
                before the power goes out.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <Printer className="h-4 w-4 text-[#475569]" />
                Print Offline Reference
              </button>
              <span className="text-xs text-[#64748B] font-mono tabular-nums">
                Checklist: {completedCount}/{checklist.length} ready ({pct}%)
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[200px] lg:min-h-0 border-t lg:border-t-0 lg:border-l border-[#E2E8F0]">
            <ResilientImage
              src="/src/assets/images/storm_readiness_kit_1797671453988.jpg"
              alt="Overhead flat-lay of a 72-hour winter storm preparedness kit including wool blanket, hand-crank radio, flashlight, thermos, gloves, and first-aid pouch"
              className="h-full w-full object-cover"
              fallbackTitle="72-Hour Storm Kit"
            />
          </div>
        </div>
      </section>

      {/* One-tap section jump bar */}
      <nav aria-label="Safety hub sections" className="flex flex-wrap items-center gap-2 no-print">
        {[
          ['#wind-chill', 'Wind Chill Calculator'],
          ['#symptom-check', 'Symptom Check'],
          ['#rescue-toolkit', 'SOS & Whistle'],
          ['#readiness-checklist', '72-Hour Checklist'],
          ['#emergency-contacts', 'Contacts & Radio'],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="h-9 inline-flex items-center rounded-md border border-[#CBD5E1] bg-white px-3.5 text-xs font-medium text-[#0F172A] hover:border-[#0369A1] hover:text-[#0369A1] transition-colors whitespace-nowrap shrink-0"
          >
            {label}
          </a>
        ))}
      </nav>

      {/* Wind Chill Calculator + Symptom Triage split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Official NWS Wind Chill & Frostbite Calculator */}
        <section id="wind-chill" className="xl:col-span-6 scroll-mt-20 rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A] flex items-center gap-2">
                <ThermometerSnowflake className="h-5 w-5 text-[#0369A1]" strokeWidth={1.8} />
                Wind Chill &amp; Frostbite Calculator
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Uses the official National Weather Service Wind Chill index.
              </p>
            </div>
            <div className="flex items-center rounded-md bg-[#F1F5F9] p-0.5 no-print">
              {(['F', 'C'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                    unit === u ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <label htmlFor="wc-temp" className="font-medium text-[#0F172A]">
                  Air temperature
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                  {displayTemp(tempF)}
                </span>
              </div>
              <input
                id="wc-temp"
                type="range"
                min={-40}
                max={40}
                step={1}
                value={tempF}
                onChange={(e) => setTempF(Number(e.target.value))}
                className="frost-slider w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <label htmlFor="wc-wind" className="font-medium text-[#0F172A]">
                  Sustained wind speed
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                  {displayWind(windMph)}
                </span>
              </div>
              <input
                id="wc-wind"
                type="range"
                min={0}
                max={60}
                step={1}
                value={windMph}
                onChange={(e) => setWindMph(Number(e.target.value))}
                className="frost-slider w-full"
              />
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#64748B]">Feels-like wind chill</div>
              <div className="font-mono text-4xl font-semibold tabular-nums text-[#0F172A]">
                {displayTemp(windChillF)}
              </div>
            </div>
            <div className="sm:text-right">
              <div className={`text-sm font-semibold ${risk.colorClass}`}>
                {risk.level} · Frostbite in {risk.timeToFrostbite}
              </div>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#475569]">
                {risk.guidance}
              </p>
            </div>
          </div>

          <div className="pt-1 flex justify-end no-print">
            <button
              type="button"
              onClick={() => {
                setTempF(weather.tempF);
                setWindMph(weather.windMph);
              }}
              className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
            >
              Sync with current weather ({displayTemp(weather.tempF)}, {displayWind(weather.windMph)})
            </button>
          </div>
        </section>

        {/* Cold-Exposure Symptom Triage Checker */}
        <section id="symptom-check" className="xl:col-span-6 scroll-mt-20 rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A] flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#D9531E]" strokeWidth={1.8} />
              Hypothermia &amp; Frostbite Symptom Check
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Select any signs you observe for immediate first-aid steps. This guide does not replace 911 or medical care.
            </p>
          </div>

          <div className="space-y-2">
            {SYMPTOMS.map((sym) => {
              const active = selectedSymptoms.includes(sym.id);
              return (
                <button
                  key={sym.id}
                  type="button"
                  onClick={() => toggleSymptom(sym.id)}
                  className={`flex w-full items-center gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F172A] bg-[#F8FAFC] text-[#0F172A] font-medium'
                      : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" strokeWidth={2.8} />}
                  </span>
                  <span>{sym.label}</span>
                </button>
              );
            })}
          </div>

          {triageAdvice ? (
            <div
              className={`rounded-md border p-4 space-y-2 ${
                triageAdvice.urgency === 'critical'
                  ? 'border-[#FECACA] bg-[#FEF2F2]'
                  : triageAdvice.urgency === 'warning'
                  ? 'border-[#FDE68A] bg-[#FFFBEB]'
                  : 'border-[#BAE6FD] bg-[#F0F9FF]'
              }`}
            >
              <div
                className={`text-sm font-semibold ${
                  triageAdvice.urgency === 'critical'
                    ? 'text-[#991B1B]'
                    : triageAdvice.urgency === 'warning'
                    ? 'text-[#92400E]'
                    : 'text-[#075985]'
                }`}
              >
                {triageAdvice.headline}
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-[#0F172A]">
                {triageAdvice.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-[#64748B] pt-1">
              Check one or more symptoms above to see recommended immediate care steps.
            </p>
          )}
        </section>
      </div>

      {/* Stranded & Low-Signal Rescue Toolkit */}
      <div id="rescue-toolkit" className="scroll-mt-20">
        <RescueBeaconPanel weather={weather} />
      </div>

      {/* 72-Hour Readiness Checklist */}
      <section id="readiness-checklist" className="scroll-mt-20 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              72-Hour Winter Readiness Checklist
            </h2>
            <p className="text-xs text-[#64748B] tabular-nums">
              {completedCount} of {checklist.length} items completed ({pct}%) · Saved automatically in your browser
            </p>
          </div>
          <button
            type="button"
            onClick={onResetChecklist}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer no-print"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Uncheck all
          </button>
        </div>

        <div className="h-1.5 w-full bg-[#E2E8F0]">
          <div
            className="h-full bg-[#15803D] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="px-6 py-3 border-b border-[#E2E8F0] flex flex-wrap gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              activeGroup === 'all'
                ? 'bg-[#0F172A] text-white'
                : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            All Groups
          </button>
          {groups.map((g) => {
            const count = checklist.filter((i) => i.group === g && i.checked).length;
            const total = checklist.filter((i) => i.group === g).length;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setActiveGroup(g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  activeGroup === g
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {g} ({count}/{total})
              </button>
            );
          })}
        </div>

        <ul className="divide-y divide-[#E2E8F0]">
          {visibleChecklist.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className="flex w-full items-start gap-3.5 px-6 py-3.5 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    item.checked
                      ? 'border-[#15803D] bg-[#15803D] text-white'
                      : 'border-[#CBD5E1] bg-white'
                  }`}
                >
                  {item.checked && <Check className="h-3 w-3" strokeWidth={2.8} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-medium ${
                      item.checked ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    {item.group} · {item.detail}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Emergency Contacts & Offline Radio Frequencies */}
      <div id="emergency-contacts" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-6 py-3.5">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Emergency Contacts
            </h2>
          </div>
          <ul className="divide-y divide-[#E2E8F0]">
            {EMERGENCY_CONTACTS.map((c) => (
              <li key={c.label} className="px-6 py-3.5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[#0F172A]">{c.label}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{c.note}</div>
                </div>
                <a
                  href={`tel:${c.number.replace(/[^\d]/g, '')}`}
                  className="font-mono text-sm font-semibold tabular-nums text-[#0369A1] hover:underline whitespace-nowrap shrink-0"
                >
                  {c.number}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-6 py-3.5 flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#0369A1]" />
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Emergency Radio Frequencies
            </h2>
          </div>
          <ul className="divide-y divide-[#E2E8F0]">
            {RADIO_FREQUENCIES.map((r) => (
              <li key={r.service} className="px-6 py-3.5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[#0F172A]">{r.service}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{r.coverage}</div>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0F172A] whitespace-nowrap shrink-0">
                  {r.frequency}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
