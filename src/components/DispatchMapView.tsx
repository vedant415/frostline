import { useMemo, useRef, useState, type FormEvent, type MouseEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Route,
  Search,
  Send,
  Wind,
  ZapOff,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/seedData';
import type {
  AppView,
  HazardReport,
  HazardStatus,
  PlowCorridor,
  WarmingCenter,
  WeatherConditions,
} from '../types/emergency';
import { computeSafeShelterRoute, ROUTE_NODES } from '../utils/routing';
import {
  calculateWindChillF,
  getFrostbiteRisk,
  searchCityAndWeather,
} from '../utils/weather';
import { ForecastChart } from './ForecastChart';
import { ResilientImage } from './ResilientImage';

interface DispatchMapViewProps {
  hazards: HazardReport[];
  shelters: WarmingCenter[];
  corridors: PlowCorridor[];
  weather: WeatherConditions;
  onUpdateWeather: (w: WeatherConditions) => void;
  selectedHazardId: string | null;
  selectedShelterId: string | null;
  onSelectHazard: (id: string | null) => void;
  onSelectShelter: (id: string | null) => void;
  onUpdateHazardStatus: (id: string, status: HazardStatus, assignedUnit?: string | null) => void;
  onAddHazardNote: (id: string, author: string, text: string) => void;
  onUpdateCorridorStatus: (id: string, status: PlowCorridor['status']) => void;
  onRequestReportAt: (coords: { x: number; y: number }) => void;
  onNavigateView: (view: AppView) => void;
  onNotify: (message: string, onUndo?: () => void) => void;
}

const RESPONSE_UNITS = [
  'Rescue 03 (Tracked)',
  'Plow Unit P-02',
  'Plow Unit P-04',
  'Salt Truck S-07',
  'Utility Crew U-12',
  'Forestry Crew F-01',
  'EMS Medic 09',
];

const START_SECTORS = ROUTE_NODES.filter((n) => n.isStartSector);

export function DispatchMapView({
  hazards,
  shelters,
  corridors,
  weather,
  onUpdateWeather,
  selectedHazardId,
  selectedShelterId,
  onSelectHazard,
  onSelectShelter,
  onUpdateHazardStatus,
  onAddHazardNote,
  onUpdateCorridorStatus,
  onRequestReportAt,
  onNavigateView,
  onNotify,
}: DispatchMapViewProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragState = useRef<{ active: boolean; startX: number; startY: number; origPanX: number; origPanY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const [showHazards, setShowHazards] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showCorridors, setShowCorridors] = useState(true);
  const [showOutages, setShowOutages] = useState(true);
  const [pinMode, setPinMode] = useState(false);

  const [hoverLabel, setHoverLabel] = useState<{ text: string; sub: string; x: number; y: number } | null>(null);

  // Safe shelter route planner state
  const [routeStartId, setRouteStartId] = useState<string>('nw-ridge');
  const [routeActive, setRouteActive] = useState(true);
  const [needPets, setNeedPets] = useState(false);
  const [needAccessible, setNeedAccessible] = useState(false);
  const [needMedical, setNeedMedical] = useState(false);
  const [copiedRoute, setCopiedRoute] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  const [selectedCorridorId, setSelectedCorridorId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [unitDraft, setUnitDraft] = useState(RESPONSE_UNITS[0]);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const windChillF = calculateWindChillF(weather.tempF, weather.windMph);
  const risk = getFrostbiteRisk(windChillF);

  const openHazards = hazards.filter((h) => h.status !== 'cleared');
  const activePowerOutages = openHazards.filter((h) => h.category === 'power_line');
  const criticalCount = openHazards.filter((h) => h.severity === 'critical').length;
  const openShelters = shelters.filter((s) => s.status !== 'standby');
  const availableBeds = openShelters.reduce((sum, s) => sum + Math.max(0, s.capacity - s.occupied), 0);
  const clearedCorridors = corridors.filter((c) => c.status === 'cleared').length;

  const selectedHazard = hazards.find((h) => h.id === selectedHazardId) ?? null;
  const selectedShelter = shelters.find((s) => s.id === selectedShelterId) ?? null;
  const selectedCorridor = corridors.find((c) => c.id === selectedCorridorId) ?? null;

  // Live Dijkstra route recalculating immediately whenever corridors or hazards change!
  const safeRoute = useMemo(() => {
    if (!routeActive) return null;
    return computeSafeShelterRoute(routeStartId, shelters, corridors, hazards, {
      requirePets: needPets,
      requireAccessible: needAccessible,
      requireMedical: needMedical,
    });
  }, [routeActive, routeStartId, shelters, corridors, hazards, needPets, needAccessible, needMedical]);

  const handleWeatherLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const next = await searchCityAndWeather(cityQuery);
      onUpdateWeather(next);
      setCityQuery('');
    } catch (err) {
      setWeatherError(err instanceof Error ? err.message : 'Unable to load weather.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleCopyRouteSms = async () => {
    if (!safeRoute) return;
    const text = `FROSTLINE SAFE ROUTE: From ${safeRoute.startNode.label} to ${safeRoute.shelter.name} (${safeRoute.shelter.address}). Est. ${safeRoute.distanceMi} mi / ${safeRoute.etaMinutes} min via ${safeRoute.corridorNames.join(', ')}.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRoute(true);
      onNotify('Copied low-bandwidth route instructions for SMS.');
      window.setTimeout(() => setCopiedRoute(false), 2000);
    } catch {
      onNotify('Copy unavailable in this browser context.');
    }
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (pinMode || zoom <= 1) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragState.current.active || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = (1000 / zoom) / rect.width;
    const scaleY = (640 / zoom) / rect.height;
    const dx = (e.clientX - dragState.current.startX) * scaleX;
    const dy = (e.clientY - dragState.current.startY) * scaleY;
    const limitX = (1000 - 1000 / zoom) / 2;
    const limitY = (640 - 640 / zoom) / 2;
    setPan({
      x: Math.max(-limitX, Math.min(limitX, dragState.current.origPanX + dx)),
      y: Math.max(-limitY, Math.min(limitY, dragState.current.origPanY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handleMapClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!pinMode || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const viewW = 1000 / zoom;
    const viewH = 640 / zoom;
    const minX = 500 - viewW / 2 - pan.x;
    const minY = 320 - viewH / 2 - pan.y;
    const svgX = Math.max(40, Math.min(960, minX + normX * viewW));
    const svgY = Math.max(40, Math.min(600, minY + normY * viewH));
    setPinMode(false);
    onRequestReportAt({ x: svgX, y: svgY });
  };

  const viewW = 1000 / zoom;
  const viewH = 640 / zoom;
  const viewX = 500 - viewW / 2 - pan.x;
  const viewY = 320 - viewH / 2 - pan.y;

  const handleNoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedHazard || !noteText.trim()) return;
    onAddHazardNote(selectedHazard.id, 'Dispatch Desk', noteText);
    setNoteText('');
  };

  const clearSelection = () => {
    onSelectHazard(null);
    onSelectShelter(null);
    setSelectedCorridorId(null);
  };

  return (
    <div className="space-y-6">
      {/* Storm summary & live Open-Meteo search banner */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#D9531E]">
                <span>{weather.alertTitle}</span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <span className="text-[#475569]">{weather.locationName}</span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <span className="font-mono tabular-nums text-[#64748B]">Updated {weather.updatedAt}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Live routing around hazards, outages, and closed roads.
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569]">
                {weather.alertSummary}
              </p>
            </div>

            <form onSubmit={handleWeatherLookup} className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Load live forecast for any city (e.g., Minneapolis, Oslo)"
                  aria-label="Search city for live winter weather"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={weatherLoading}
                className="h-10 rounded-md border border-[#0F172A] bg-[#0F172A] px-4 text-sm font-medium text-white hover:bg-[#1E293B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {weatherLoading ? 'Loading...' : 'Check City'}
              </button>
              {weatherError && (
                <span className="text-xs text-[#DC2626]">{weatherError}</span>
              )}
            </form>

            {/* Clear one-tap starting points for anyone arriving during a storm */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-[#64748B] mr-1">Quick actions:</span>
              <button
                type="button"
                onClick={() => {
                  setRouteActive(true);
                  setShowShelters(true);
                  document.getElementById('route-planner-bar')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="h-8 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:border-[#0369A1] hover:text-[#0369A1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Find Nearest Shelter
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCorridors(true);
                  const blocked = corridors.find((c) => c.status === 'impassable') ?? corridors[0];
                  if (blocked) {
                    setSelectedCorridorId(blocked.id);
                    onSelectHazard(null);
                    onSelectShelter(null);
                  }
                  document.getElementById('dispatch-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="h-8 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:border-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Check Closed Roads
              </button>
              <button
                type="button"
                onClick={() => {
                  setPinMode(true);
                  document.getElementById('dispatch-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="h-8 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:border-[#D9531E] hover:text-[#D9531E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Pin a Hazard
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('safety')}
                className="h-8 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:border-[#D9531E] hover:text-[#D9531E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Stranded? SOS Kit
              </button>
            </div>
          </div>

          <div className="relative lg:col-span-4 min-h-[180px] lg:min-h-0 border-t lg:border-t-0 lg:border-l border-[#E2E8F0]">
            <ResilientImage
              src="/src/assets/images/winter_response_truck_1797671454169.jpg"
              alt="Municipal snowplow and winter response crew clearing a snowy avenue at dusk"
              className="h-full w-full object-cover"
              fallbackTitle="Winter Response Operations"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent flex items-end p-5">
              <div className="text-white">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-semibold tabular-nums">{windChillF}°F</span>
                  <span className="text-xs text-[#E2E8F0]">wind chill · {risk.timeToFrostbite}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 font-mono text-xs tabular-nums text-[#CBD5E1]">
                  <span>Air {weather.tempF}°F</span>
                  <span aria-hidden="true">·</span>
                  <span>Wind {weather.windMph} mph</span>
                  <span aria-hidden="true">·</span>
                  <span>Vis {weather.visibilityMi} mi</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column interactive metric strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#E2E8F0] divide-y lg:divide-y-0 divide-[#E2E8F0]">
          <button
            type="button"
            onClick={() => onNavigateView('incidents')}
            className="p-4 sm:px-6 text-left border-r border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#64748B]">Active Hazards →</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                {openHazards.length}
              </span>
              <span className="text-xs font-medium text-[#DC2626] tabular-nums">
                {criticalCount} critical
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('shelters')}
            className="p-4 sm:px-6 text-left lg:border-r border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#64748B]">Warming Centers →</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                {openShelters.length}
              </span>
              <span className="text-xs text-[#15803D] font-medium tabular-nums">
                {availableBeds} beds open
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCorridors(true);
              const nextCor = corridors.find((c) => c.status !== 'cleared') ?? corridors[0];
              if (nextCor) {
                setSelectedCorridorId(nextCor.id);
                onSelectHazard(null);
                onSelectShelter(null);
              }
              document.getElementById('dispatch-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="p-4 sm:px-6 text-left border-r border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#64748B]">Plow Corridors →</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                {clearedCorridors}/{corridors.length}
              </span>
              <span className="text-xs text-[#475569]">cleared</span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowOutages(true);
              if (activePowerOutages[0]) {
                onSelectHazard(activePowerOutages[0].id);
                onSelectShelter(null);
                setSelectedCorridorId(null);
              }
              document.getElementById('dispatch-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="p-4 sm:px-6 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#64748B]">Power Outage Zones →</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  activePowerOutages.length > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                }`}
              >
                {activePowerOutages.length}
              </span>
              <span className="text-xs text-[#475569]">
                {activePowerOutages.length > 0 ? 'inspect fault' : 'grid nominal'}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Safe Shelter Route Planner bar — interactive Dijkstra routing */}
      <section id="route-planner-bar" className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:px-5 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRouteActive((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                routeActive
                  ? 'bg-[#0369A1] text-white'
                  : 'border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <Route className="h-3.5 w-3.5" />
              Safe Shelter Route {routeActive ? 'On' : 'Off'}
            </button>

            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="route-start" className="text-[#475569] whitespace-nowrap">
                From:
              </label>
              <select
                id="route-start"
                value={routeStartId}
                onChange={(e) => {
                  setRouteStartId(e.target.value);
                  setRouteActive(true);
                }}
                className="h-9 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#0F172A]"
              >
                {START_SECTORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  ['Pets', needPets, setNeedPets],
                  ['Accessible', needAccessible, setNeedAccessible],
                  ['Medical', needMedical, setNeedMedical],
                ] as const
              ).map(([label, checked, setter]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setter((v) => !v);
                    setRouteActive(true);
                  }}
                  className={`h-8 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    checked
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {safeRoute && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[#334155]">
                Best open site: <strong className="text-[#0F172A]">{safeRoute.shelter.name}</strong>
              </span>
              <span className="font-mono tabular-nums text-[#0369A1] font-semibold">
                {safeRoute.distanceMi} mi · ~{safeRoute.etaMinutes} min
              </span>
              <button
                type="button"
                onClick={handleCopyRouteSms}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedRoute ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5 text-[#475569]" />}
                {copiedRoute ? 'Copied' : 'Copy SMS'}
              </button>
            </div>
          )}
        </div>

        {routeActive && safeRoute && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#E2E8F0] pt-2.5 text-xs text-[#475569]">
            <span>
              Via: <strong className="text-[#0F172A] font-medium">{safeRoute.corridorNames.join(' → ')}</strong>
            </span>
            {safeRoute.avoidedHazards.length > 0 && (
              <span className="text-[#15803D]">
                Avoiding {safeRoute.avoidedHazards.map((h) => h.code).join(', ')}
              </span>
            )}
            {safeRoute.warnings.length > 0 && (
              <span className={safeRoute.usesImpassableRoad ? 'text-[#DC2626] font-medium' : 'text-[#B45309]'}>
                {safeRoute.warnings[0]}
              </span>
            )}
          </div>
        )}
        {routeActive && !safeRoute && (
          <p className="border-t border-[#E2E8F0] pt-2.5 text-xs text-[#DC2626]">
            No currently open warming center matches all selected requirements. Try relaxing a filter above.
          </p>
        )}
      </section>

      {/* Main map + inspector split */}
      <div id="dispatch-map-section" className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHazards((v) => !v)}
                className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showHazards
                    ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]'
                }`}
              >
                Hazards ({openHazards.length})
              </button>
              <button
                type="button"
                onClick={() => setShowShelters((v) => !v)}
                className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showShelters
                    ? 'bg-[#F0F9FF] text-[#075985] border border-[#BAE6FD]'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]'
                }`}
              >
                Shelters ({shelters.length})
              </button>
              <button
                type="button"
                onClick={() => setShowCorridors((v) => !v)}
                className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showCorridors
                    ? 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]'
                }`}
              >
                Plow Routes ({corridors.length})
              </button>
              <button
                type="button"
                onClick={() => setShowOutages((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showOutages
                    ? 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]'
                }`}
              >
                <ZapOff className="h-3 w-3" />
                Outages ({activePowerOutages.length})
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPinMode((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pinMode
                    ? 'bg-[#D9531E] text-white'
                    : 'border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                {pinMode ? 'Click map' : 'Drop Pin'}
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => {
                  setZoom((z) => {
                    const next = Math.max(1, Number((z - 0.25).toFixed(2)));
                    if (next === 1) setPan({ x: 0, y: 0 });
                    return next;
                  });
                }}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset map view"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <LocateFixed className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="relative bg-[#EFF3F6]">
            {pinMode && (
              <div className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-md bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white shadow-sm">
                Click any street or sector to pin and report a hazard
              </div>
            )}

            {hoverLabel && !pinMode && (
              <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-md border border-[#CBD5E1] bg-white/95 px-3 py-1.5 shadow-sm">
                <div className="text-xs font-semibold text-[#0F172A]">{hoverLabel.text}</div>
                <div className="text-[11px] text-[#475569]">{hoverLabel.sub}</div>
              </div>
            )}

            <svg
              ref={svgRef}
              viewBox={`${viewX} ${viewY} ${viewW} ${viewH}`}
              onClick={handleMapClick}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                handlePointerUp();
                setHoverLabel(null);
              }}
              role="img"
              aria-label="Interactive Northridge County winter emergency dispatch map"
              className={`block w-full aspect-[1000/640] select-none touch-none ${
                pinMode ? 'cursor-crosshair' : zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
              }`}
            >
              <rect x="0" y="0" width="1000" height="640" fill="#EFF3F6" />

              {/* Lake Harborview */}
              <path
                d="M 885 0 C 850 110, 865 205, 895 290 C 920 365, 912 465, 945 640 L 1000 640 L 1000 0 Z"
                fill="#D6E6F2"
                stroke="#B8D2E6"
                strokeWidth="1.5"
              />

              {/* Greenbelts / Parks */}
              <path d="M 85 170 L 210 140 L 235 230 L 115 265 Z" fill="#E2EAE5" />
              <path d="M 560 470 L 705 445 L 745 565 L 590 585 Z" fill="#E2EAE5" />
              <path d="M 380 35 L 520 30 L 535 120 L 405 130 Z" fill="#E2EAE5" />

              {/* Dynamic power outage zone tied directly to active power_line hazards */}
              {showOutages &&
                activePowerOutages.map((hz) => (
                  <g key={`outage-${hz.id}`}>
                    <circle
                      cx={hz.mapX}
                      cy={hz.mapY}
                      r="92"
                      fill="#F59E0B"
                      fillOpacity="0.14"
                      stroke="#D97706"
                      strokeWidth="1.5"
                      strokeDasharray="6 5"
                    />
                    <text
                      x={hz.mapX}
                      y={hz.mapY - 72}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#92400E"
                      fontFamily="Public Sans, sans-serif"
                    >
                      OUTAGE ZONE ({hz.affectedCount} homes)
                    </text>
                  </g>
                ))}

              {/* Mill Creek river */}
              <path
                d="M 0 430 C 120 405, 195 365, 290 385 C 405 410, 495 320, 615 310 C 715 300, 815 325, 905 312"
                fill="none"
                stroke="#BDD4E7"
                strokeWidth="16"
                strokeLinecap="round"
              />

              {/* Secondary city street grid */}
              <g stroke="#DCE3EA" strokeWidth="1.2">
                <line x1="80" y1="80" x2="860" y2="80" />
                <line x1="60" y1="185" x2="855" y2="185" />
                <line x1="60" y1="350" x2="865" y2="350" />
                <line x1="80" y1="520" x2="880" y2="520" />
                <line x1="150" y1="40" x2="150" y2="600" />
                <line x1="290" y1="40" x2="290" y2="600" />
                <line x1="560" y1="40" x2="560" y2="600" />
                <line x1="720" y1="40" x2="720" y2="600" />
              </g>

              {/* Quiet district labels */}
              <g fill="#64748B" fontSize="11" fontFamily="Public Sans, sans-serif" fontWeight="600" letterSpacing="0.06em">
                <text x="112" y="96">NORTHWEST</text>
                <text x="392" y="84">NORTH END</text>
                <text x="615" y="96">EASTSIDE</text>
                <text x="412" y="330">CENTRAL</text>
                <text x="95" y="338">WESTGATE</text>
                <text x="395" y="542">SOUTHSIDE</text>
                <text x="910" y="180" fill="#4A7495">HARBORVIEW</text>
                <text x="928" y="196" fill="#4A7495">BAY</text>
              </g>

              {/* Plow corridors — clickable to inspect & update live status */}
              {showCorridors &&
                corridors.map((cor) => {
                  const isSelected = selectedCorridorId === cor.id;
                  const strokeColor =
                    cor.status === 'cleared'
                      ? '#15803D'
                      : cor.status === 'plowing'
                      ? '#D97706'
                      : '#DC2626';
                  const dash =
                    cor.status === 'cleared'
                      ? undefined
                      : cor.status === 'plowing'
                      ? '10 6'
                      : '4 6';
                  return (
                    <g
                      key={cor.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCorridorId(cor.id);
                        onSelectHazard(null);
                        onSelectShelter(null);
                      }}
                      onMouseEnter={() =>
                        setHoverLabel({
                          text: cor.name,
                          sub: `${cor.status.charAt(0).toUpperCase() + cor.status.slice(1)} · Click to update plow status`,
                          x: 0,
                          y: 0,
                        })
                      }
                      onMouseLeave={() => setHoverLabel(null)}
                      className="cursor-pointer"
                    >
                      <polyline points={cor.points} fill="none" stroke="transparent" strokeWidth="18" />
                      <polyline
                        points={cor.points}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth={isSelected ? 10 : 7}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={cor.points}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 5.5 : 3.5}
                        strokeDasharray={dash}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}

              {/* Highlighted Dijkstra Safe Shelter Route */}
              {safeRoute && (
                <g pointerEvents="none">
                  <polyline
                    points={safeRoute.polylinePoints}
                    fill="none"
                    stroke="#0369A1"
                    strokeWidth="12"
                    strokeOpacity="0.22"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={safeRoute.polylinePoints}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="4.5"
                    strokeDasharray="10 5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="route-flow-line"
                  />
                  {/* Start marker */}
                  <circle
                    cx={safeRoute.startNode.x}
                    cy={safeRoute.startNode.y}
                    r="8"
                    fill="#0F172A"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x={safeRoute.startNode.x}
                    y={safeRoute.startNode.y + 3.2}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="700"
                    fill="#FFFFFF"
                    fontFamily="Public Sans, sans-serif"
                  >
                    A
                  </text>
                </g>
              )}

              {/* Warming Center markers */}
              {showShelters &&
                shelters.map((sh) => {
                  const active = selectedShelterId === sh.id || safeRoute?.shelter.id === sh.id;
                  const fill =
                    sh.status === 'standby'
                      ? '#64748B'
                      : sh.status === 'near_full'
                      ? '#B45309'
                      : '#0369A1';
                  return (
                    <g
                      key={sh.id}
                      transform={`translate(${sh.mapX}, ${sh.mapY})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectShelter(sh.id);
                        onSelectHazard(null);
                        setSelectedCorridorId(null);
                      }}
                      onMouseEnter={() =>
                        setHoverLabel({
                          text: sh.name,
                          sub:
                            sh.status === 'standby'
                              ? 'Standby site · Ready to open'
                              : `${sh.capacity - sh.occupied} open beds · ${sh.hours}`,
                          x: sh.mapX,
                          y: sh.mapY,
                        })
                      }
                      onMouseLeave={() => setHoverLabel(null)}
                      className="cursor-pointer"
                    >
                      {active && (
                        <rect x="-18" y="-18" width="36" height="36" rx="8" fill="#0369A1" opacity="0.22" />
                      )}
                      <rect x="-12" y="-12" width="24" height="24" rx="5" fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                      <path
                        d="M -5 1 L 0 -4 L 5 1 M -3.5 0 L -3.5 5 L 3.5 5 L 3.5 0"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}

              {/* Active Hazard markers */}
              {showHazards &&
                hazards
                  .filter((h) => h.status !== 'cleared')
                  .map((hz) => {
                    const active = selectedHazardId === hz.id;
                    const fill =
                      hz.severity === 'critical'
                        ? '#DC2626'
                        : hz.severity === 'high'
                        ? '#D9531E'
                        : '#CA8A04';
                    return (
                      <g
                        key={hz.id}
                        transform={`translate(${hz.mapX}, ${hz.mapY})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectHazard(hz.id);
                          onSelectShelter(null);
                          setSelectedCorridorId(null);
                        }}
                        onMouseEnter={() =>
                          setHoverLabel({
                            text: `${hz.code}: ${hz.title}`,
                            sub: `${hz.severity.toUpperCase()} · ${hz.assignedUnit ?? 'Awaiting dispatch'}`,
                            x: hz.mapX,
                            y: hz.mapY,
                          })
                        }
                        onMouseLeave={() => setHoverLabel(null)}
                        className="cursor-pointer"
                      >
                        {active && <circle r="20" fill={fill} opacity="0.22" />}
                        {hz.severity === 'critical' ? (
                          <polygon points="0,-13 13,0 0,13 -13,0" fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                        ) : (
                          <circle r="10.5" fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                        )}
                        <text
                          y="3.8"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill="#FFFFFF"
                          fontFamily="Public Sans, sans-serif"
                        >
                          !
                        </text>
                      </g>
                    );
                  })}
            </svg>

            {/* Map legend */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] bg-white px-4 py-2.5 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rotate-45 bg-[#DC2626]" aria-hidden="true" />
                Critical
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#D9531E]" aria-hidden="true" />
                High / Moderate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-[3px] bg-[#0369A1]" aria-hidden="true" />
                Warming center
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#0284C7]" aria-hidden="true" />
                Safe route
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F59E0B]/40 border border-[#D97706]" aria-hidden="true" />
                Outage zone
              </span>
              <span className="ml-auto text-[11px] text-[#64748B]">
                Click any road to update plow status
              </span>
            </div>
          </div>
        </section>

        {/* Right-side Inspector or Priority Dispatch Queue */}
        <section className="xl:col-span-4 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          {selectedHazard ? (
            <div className="divide-y divide-[#E2E8F0]">
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-medium text-[#475569] tabular-nums">
                    {selectedHazard.code} · {CATEGORY_LABELS[selectedHazard.category]}
                  </span>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-[#0369A1] hover:underline font-medium cursor-pointer"
                  >
                    Back to queue
                  </button>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-[#0F172A]">
                  {selectedHazard.title}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                  <span
                    className={`font-semibold ${
                      selectedHazard.severity === 'critical'
                        ? 'text-[#DC2626]'
                        : selectedHazard.severity === 'high'
                        ? 'text-[#D9531E]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {selectedHazard.severity.charAt(0).toUpperCase() + selectedHazard.severity.slice(1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedHazard.status === 'cleared'
                      ? 'Cleared'
                      : selectedHazard.status === 'dispatched'
                      ? 'Dispatched'
                      : 'Open'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedHazard.reportedAt}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#334155]">
                  {selectedHazard.description}
                </p>
                <div className="mt-3 space-y-1 text-xs text-[#475569]">
                  <div>Location: <span className="text-[#0F172A] font-medium">{selectedHazard.address}</span> ({selectedHazard.sector})</div>
                  <div>Reported by: <span className="text-[#0F172A]">{selectedHazard.reportedBy}</span> · Est. {selectedHazard.affectedCount} affected</div>
                  <div>Assigned unit: <span className="text-[#0F172A] font-medium">{selectedHazard.assignedUnit ?? 'Unassigned'}</span></div>
                </div>
                {selectedHazard.category === 'power_line' && selectedHazard.status !== 'cleared' && (
                  <p className="mt-3 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-3 py-2">
                    Clearing this power line automatically removes the outage zone overlay and re-opens safer routing.
                  </p>
                )}
              </div>

              <div className="p-5 space-y-3 bg-[#F8FAFC]">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Assign response unit"
                    value={unitDraft}
                    onChange={(e) => setUnitDraft(e.target.value)}
                    className="h-9 flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A]"
                  >
                    {RESPONSE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onUpdateHazardStatus(selectedHazard.id, 'dispatched', unitDraft)}
                    className="h-9 rounded-md bg-[#0F172A] px-3 text-xs font-medium text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Dispatch
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {selectedHazard.status !== 'cleared' ? (
                    <button
                      type="button"
                      onClick={() => onUpdateHazardStatus(selectedHazard.id, 'cleared')}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#15803D] bg-white px-3 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Cleared
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateHazardStatus(selectedHazard.id, 'open', null)}
                      className="h-9 flex-1 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      Reopen Incident
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateView('incidents')}
                    className="h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Full Log
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3">
                <div className="text-xs font-semibold text-[#0F172A]">
                  Field Notes ({selectedHazard.notes.length})
                </div>
                {selectedHazard.notes.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No field notes logged yet.</p>
                ) : (
                  <ul className="space-y-2.5 max-h-40 overflow-y-auto">
                    {selectedHazard.notes.map((n) => (
                      <li key={n.id} className="text-xs leading-relaxed">
                        <div className="flex items-center justify-between text-[#64748B]">
                          <span className="font-semibold text-[#0F172A]">{n.author}</span>
                          <span className="font-mono tabular-nums">{n.timestamp}</span>
                        </div>
                        <p className="text-[#334155] mt-0.5">{n.text}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <form onSubmit={handleNoteSubmit} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add status update..."
                    aria-label="Add field note"
                    className="h-9 flex-1 rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="submit"
                    aria-label="Send field note"
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F172A] text-white hover:bg-[#1E293B] cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          ) : selectedShelter ? (
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#0369A1]">{selectedShelter.type}</span>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[#0369A1] hover:underline font-medium cursor-pointer"
                >
                  Back to queue
                </button>
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  {selectedShelter.name}
                </h2>
                <p className="mt-1 text-sm text-[#475569]">{selectedShelter.address}</p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-[#64748B]">
                  {selectedShelter.hours} · {selectedShelter.phone}
                </p>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#475569]">Occupancy</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                    {selectedShelter.occupied} / {selectedShelter.capacity} beds
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      selectedShelter.status === 'near_full'
                        ? 'bg-[#D97706]'
                        : selectedShelter.status === 'standby'
                        ? 'bg-[#94A3B8]'
                        : 'bg-[#0369A1]'
                    }`}
                    style={{
                      width: `${Math.min(100, (selectedShelter.occupied / Math.max(1, selectedShelter.capacity)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#475569]">
                {selectedShelter.transitNote}
              </p>
              <button
                type="button"
                onClick={() => onNavigateView('shelters')}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#0F172A] px-4 text-sm font-medium text-white hover:bg-[#1E293B] cursor-pointer"
              >
                <Building2 className="h-4 w-4" />
                Manage Warming Centers
              </button>
            </div>
          ) : selectedCorridor ? (
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#475569]">{selectedCorridor.priority} Corridor</span>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[#0369A1] hover:underline font-medium cursor-pointer"
                >
                  Back to queue
                </button>
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  {selectedCorridor.name}
                </h2>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      selectedCorridor.status === 'cleared'
                        ? 'text-[#15803D]'
                        : selectedCorridor.status === 'plowing'
                        ? 'text-[#B45309]'
                        : 'text-[#DC2626]'
                    }`}
                  >
                    {selectedCorridor.status.charAt(0).toUpperCase() + selectedCorridor.status.slice(1)}
                  </span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <span className="text-[#64748B]">Updated {selectedCorridor.lastPass}</span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#334155]">
                  {selectedCorridor.surfaceNote}
                </p>
              </div>

              {/* Interactive live plow corridor status control — triggers instant reroute! */}
              <div className="border-t border-[#E2E8F0] pt-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#0F172A]">
                  Update Live Road Status
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['cleared', 'Cleared', 'border-[#15803D] bg-[#F0FDF4] text-[#166534]'],
                      ['plowing', 'Plowing', 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]'],
                      ['impassable', 'Closed', 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'],
                    ] as const
                  ).map(([st, label, activeClasses]) => {
                    const isActive = selectedCorridor.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          const prevStatus = selectedCorridor.status;
                          onUpdateCorridorStatus(selectedCorridor.id, st);
                          onNotify(
                            `${selectedCorridor.name} marked ${label.toLowerCase()} — route updated.`,
                            prevStatus !== st
                              ? () => onUpdateCorridorStatus(selectedCorridor.id, prevStatus)
                              : undefined
                          );
                        }}
                        className={`h-9 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? activeClasses
                            : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                  <Navigation className="h-3.5 w-3.5 shrink-0" />
                  Changing road status instantly recalculates the Safe Shelter Route on the map.
                </p>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Priority Queue
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateView('incidents')}
                  className="text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>

              {openHazards.length === 0 ? (
                <div className="p-8 text-center">
                  <Wind className="mx-auto h-7 w-7 text-[#15803D]" />
                  <p className="mt-2 text-sm font-medium text-[#0F172A]">All active hazards cleared</p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    New community or responder reports will appear here immediately.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] max-h-[470px] overflow-y-auto">
                  {openHazards.slice(0, 6).map((hz) => (
                    <li key={hz.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectHazard(hz.id);
                          onSelectShelter(null);
                          setSelectedCorridorId(null);
                        }}
                        className="w-full px-5 py-3.5 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              hz.severity === 'critical'
                                ? 'text-[#DC2626]'
                                : hz.severity === 'high'
                                ? 'text-[#D9531E]'
                                : 'text-[#B45309]'
                            }`}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {hz.severity.charAt(0).toUpperCase() + hz.severity.slice(1)}
                          </span>
                          <span className="font-mono tabular-nums text-[#64748B]">
                            {hz.code} · {hz.reportedAt}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-medium text-[#0F172A] leading-snug">
                          {hz.title}
                        </div>
                        <div className="mt-1 text-xs text-[#64748B] truncate">
                          {hz.address} · {hz.assignedUnit ?? 'Awaiting dispatch'}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      {/* 12-Hour Storm Forecast Curve */}
      <ForecastChart
        points={weather.forecast}
        locationName={weather.locationName}
        source={weather.source}
      />
    </div>
  );
}
