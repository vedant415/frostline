import { useMemo, useState } from 'react';
import { MapPin, Minus, Phone, Plus, Search } from 'lucide-react';
import type { WarmingCenter } from '../types/emergency';
import { ResilientImage } from './ResilientImage';

interface SheltersViewProps {
  shelters: WarmingCenter[];
  onUpdateOccupancy: (id: string, delta: number) => void;
  onReserveSpot: (shelter: WarmingCenter) => void;
  onToggleStandby: (id: string) => void;
  onLocateOnMap: (shelterId: string) => void;
}

type ShelterFilter = 'all' | 'open' | 'accessible' | 'pets' | 'generator';

const AMENITY_LABELS: Record<WarmingCenter['amenities'][number], string> = {
  generator: 'Backup generator',
  accessible: 'Accessible entry',
  pets: 'Pets allowed',
  meals: 'Hot meals',
  medical: 'Medical support',
  charging: 'Charging stations',
};

export function SheltersView({
  shelters,
  onUpdateOccupancy,
  onReserveSpot,
  onToggleStandby,
  onLocateOnMap,
}: SheltersViewProps) {
  const [filter, setFilter] = useState<ShelterFilter>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'closest' | 'beds'>('closest');

  const totals = useMemo(() => {
    const active = shelters.filter((s) => s.status !== 'standby');
    const capacity = active.reduce((sum, s) => sum + s.capacity, 0);
    const occupied = active.reduce((sum, s) => sum + s.occupied, 0);
    return {
      openCount: active.length,
      standbyCount: shelters.length - active.length,
      capacity,
      occupied,
      available: Math.max(0, capacity - occupied),
    };
  }, [shelters]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = shelters.filter((sh) => {
      if (filter === 'open' && sh.status === 'standby') return false;
      if (filter === 'accessible' && !sh.amenities.includes('accessible')) return false;
      if (filter === 'pets' && !sh.amenities.includes('pets')) return false;
      if (filter === 'generator' && !sh.amenities.includes('generator')) return false;
      if (
        q &&
        !sh.name.toLowerCase().includes(q) &&
        !sh.address.toLowerCase().includes(q) &&
        !sh.sector.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'beds') {
        const openA = a.status === 'standby' ? -1 : a.capacity - a.occupied;
        const openB = b.status === 'standby' ? -1 : b.capacity - b.occupied;
        return openB - openA;
      }
      return a.distanceMiles - b.distanceMiles;
    });
  }, [shelters, filter, query, sortBy]);

  return (
    <div className="space-y-6">
      {/* Editorial warming center banner */}
      <section className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-medium text-[#0369A1]">
                Municipal Warming Network · Free &amp; Open to Everyone
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
                Find safe indoor heat, meals, and device charging.
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#475569]">
                No ID or registration required at any warming center. Staff can adjust live bed
                counts below so dispatchers can direct families to open capacity immediately.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#E2E8F0] pt-4">
              <div>
                <div className="text-xs text-[#64748B]">Open Now</div>
                <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
                  {totals.openCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Available Beds</div>
                <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#15803D]">
                  {totals.available}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">On Standby</div>
                <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#475569]">
                  {totals.standbyCount}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[200px] lg:min-h-0 border-t lg:border-t-0 lg:border-l border-[#E2E8F0]">
            <ResilientImage
              src="/src/assets/images/warming_center_hall_1797671452592.jpg"
              alt="Inside a warm, softly lit community center warming shelter with cots, wool blankets, and hot beverages during snowfall"
              className="h-full w-full object-cover"
              fallbackTitle="Community Warming Center"
            />
          </div>
        </div>
      </section>

      {/* Search + segmented filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/60">
          {(
            [
              ['all', 'All Sites'],
              ['open', 'Open Now'],
              ['accessible', 'Accessible'],
              ['pets', 'Pets Allowed'],
              ['generator', 'Backup Power'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === key
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            aria-label="Sort warming centers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'closest' | 'beds')}
            className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] shrink-0"
          >
            <option value="closest">Sort: Closest</option>
            <option value="beds">Sort: Most Open Beds</option>
          </select>

          <div className="relative flex-1 md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter name or street"
              aria-label="Filter warming centers"
              className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>
        </div>
      </div>

      {/* Shelter directory grid */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No warming centers match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-3 text-sm font-medium text-[#0369A1] hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((sh) => {
            const pct = Math.min(100, Math.round((sh.occupied / Math.max(1, sh.capacity)) * 100));
            const remaining = Math.max(0, sh.capacity - sh.occupied);
            const statusText =
              sh.status === 'standby'
                ? 'Standby'
                : sh.status === 'near_full'
                ? 'Near full'
                : 'Open';
            const statusColor =
              sh.status === 'standby'
                ? 'text-[#64748B]'
                : sh.status === 'near_full'
                ? 'text-[#B45309]'
                : 'text-[#15803D]';
            const barColor =
              sh.status === 'standby'
                ? 'bg-[#94A3B8]'
                : sh.status === 'near_full'
                ? 'bg-[#D97706]'
                : 'bg-[#0369A1]';

            return (
              <article
                key={sh.id}
                className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#64748B]">
                        <span className={`font-semibold ${statusColor}`}>{statusText}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sh.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{sh.distanceMiles} mi</span>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-semibold text-[#0F172A]">
                        {sh.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-[#475569]">{sh.address}</p>
                    </div>
                  </div>

                  {/* Occupancy bar */}
                  <div className="pt-1">
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="text-[#475569]">
                        {sh.status === 'standby'
                          ? 'Awaiting activation'
                          : `${remaining} beds available`}
                      </span>
                      <span className="font-mono tabular-nums text-[#0F172A] font-medium">
                        {sh.occupied}/{sh.capacity} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div className={`h-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  {/* Quiet unboxed amenities metadata */}
                  <p className="text-xs leading-relaxed text-[#475569]">
                    {sh.amenities.map((a) => AMENITY_LABELS[a]).join(' · ')}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {sh.transitNote} · Updated {sh.lastUpdated}
                  </p>
                </div>

                {/* Card actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onLocateOnMap(sh.id)}
                      className="inline-flex items-center gap-1 font-medium text-[#0369A1] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Show on map
                    </button>
                    <a
                      href={`tel:${sh.phone.replace(/[^\d]/g, '')}`}
                      className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A] whitespace-nowrap shrink-0 font-mono tabular-nums"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {sh.phone}
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    {sh.status === 'standby' ? (
                      <button
                        type="button"
                        onClick={() => onToggleStandby(sh.id)}
                        className="h-9 rounded-md bg-[#0F172A] px-3.5 text-xs font-medium text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Activate Site
                      </button>
                    ) : (
                      <>
                        {remaining > 0 && (
                          <button
                            type="button"
                            onClick={() => onReserveSpot(sh)}
                            className="h-8 rounded-md bg-[#0369A1] px-3 text-xs font-semibold text-white hover:bg-[#075985] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Heading Here
                          </button>
                        )}
                        <div className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-white">
                          <button
                            type="button"
                            aria-label={`Remove one occupant from ${sh.name}`}
                            onClick={() => onUpdateOccupancy(sh.id, -1)}
                            className="flex h-8 w-8 items-center justify-center text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2 font-mono text-xs tabular-nums text-[#475569]">
                            Staff
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one occupant to ${sh.name}`}
                            onClick={() => onUpdateOccupancy(sh.id, 1)}
                            className="flex h-8 w-8 items-center justify-center text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
