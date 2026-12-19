import {
  AlertTriangle,
  Building2,
  HeartHandshake,
  Map,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppView, WeatherConditions } from '../types/emergency';
import { calculateWindChillF } from '../utils/weather';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  openHazardsCount: number;
  openAidCount: number;
  openSheltersCount: number;
  weather: WeatherConditions;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: typeof Map;
}> = [
  { id: 'map', label: 'Dispatch Map', icon: Map },
  { id: 'shelters', label: 'Warming Centers', icon: Building2 },
  { id: 'incidents', label: 'Hazard Reports', icon: AlertTriangle },
  { id: 'aid', label: 'Neighbor Aid', icon: HeartHandshake },
  { id: 'safety', label: 'Safety Hub', icon: ShieldCheck },
];

export function Sidebar({
  activeView,
  onSelectView,
  openHazardsCount,
  openAidCount,
  openSheltersCount,
  weather,
  mobileOpen,
  onCloseMobile,
  onResetDemo,
}: SidebarProps) {
  const windChillF = calculateWindChillF(weather.tempF, weather.windMph);

  const countFor = (id: AppView): number | null => {
    if (id === 'incidents') return openHazardsCount;
    if (id === 'aid') return openAidCount;
    if (id === 'shelters') return openSheltersCount;
    return null;
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E2E8F0]">
      {/* Brand mark */}
      <div className="flex h-16 items-center justify-between px-6 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => {
            onSelectView('map');
            onCloseMobile();
          }}
          className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Frostline
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const count = countFor(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#64748B]'}`}
                  strokeWidth={1.9}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet weather & emergency reference footer */}
      <div className="border-t border-[#E2E8F0] px-5 py-4 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#0F172A] truncate">
            {weather.locationName}
          </div>
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[#475569]">
            <span>{weather.tempF}°F</span>
            <span aria-hidden="true">·</span>
            <span>Feels {windChillF}°F</span>
            <span aria-hidden="true">·</span>
            <span>{weather.windMph} mph</span>
          </div>
          <div className="text-[12px] leading-snug text-[#64748B]">
            {weather.source === 'live'
              ? `Live Open-Meteo reading · ${weather.updatedAt}`
              : 'Sample county scenario · Search city on map for live weather'}
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] pt-3 flex items-center justify-between text-xs">
          <a
            href="tel:911"
            className="inline-flex items-center gap-1.5 font-semibold text-[#DC2626] hover:underline whitespace-nowrap shrink-0"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Emergency 911
          </a>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset data
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
