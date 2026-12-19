import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Download,
  MapPin,
  Search,
  Send,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/seedData';
import type {
  HazardReport,
  HazardSeverity,
  HazardStatus,
} from '../types/emergency';

interface IncidentsViewProps {
  hazards: HazardReport[];
  onUpdateStatus: (id: string, status: HazardStatus, assignedUnit?: string | null) => void;
  onAddNote: (id: string, author: string, text: string) => void;
  onLocateOnMap: (hazardId: string) => void;
  onOpenReportModal: () => void;
}

const SEVERITY_RANK: Record<HazardSeverity, number> = {
  critical: 3,
  high: 2,
  moderate: 1,
};

const UNITS = [
  'Rescue 03 (Tracked)',
  'Plow Unit P-02',
  'Plow Unit P-04',
  'Salt Truck S-07',
  'Utility Crew U-12',
  'Forestry Crew F-01',
  'EMS Medic 09',
];

export function IncidentsView({
  hazards,
  onUpdateStatus,
  onAddNote,
  onLocateOnMap,
  onOpenReportModal,
}: IncidentsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | HazardStatus>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | HazardSeverity>('all');
  const [sortBy, setSortBy] = useState<'severity' | 'affected' | 'code'>('severity');
  const [sortAsc, setSortAsc] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unitDraft, setUnitDraft] = useState(UNITS[0]);
  const [noteAuthor, setNoteAuthor] = useState('Dispatch Desk');
  const [noteText, setNoteText] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = hazards.filter((h) => {
      if (statusFilter !== 'all' && h.status !== statusFilter) return false;
      if (severityFilter !== 'all' && h.severity !== severityFilter) return false;
      if (
        q &&
        !h.title.toLowerCase().includes(q) &&
        !h.address.toLowerCase().includes(q) &&
        !h.code.toLowerCase().includes(q) &&
        !h.sector.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'severity') {
        cmp = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
      } else if (sortBy === 'affected') {
        cmp = a.affectedCount - b.affectedCount;
      } else {
        cmp = a.code.localeCompare(b.code);
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [hazards, query, statusFilter, severityFilter, sortBy, sortAsc]);

  const selected = hazards.find((h) => h.id === selectedId) ?? null;

  const toggleSort = (col: 'severity' | 'affected' | 'code') => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Code', 'Severity', 'Status', 'Category', 'Title', 'Address', 'Sector', 'Unit', 'Affected', 'Reported'];
    const rows = filtered.map((h) => [
      h.code,
      h.severity,
      h.status,
      CATEGORY_LABELS[h.category],
      `"${h.title.replace(/"/g, '""')}"`,
      `"${h.address.replace(/"/g, '""')}"`,
      h.sector,
      `"${(h.assignedUnit || 'Unassigned').replace(/"/g, '""')}"`,
      String(h.affectedCount),
      h.reportedAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'frostline-hazard-log.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const submitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    onAddNote(selected.id, noteAuthor, noteText);
    setNoteText('');
  };

  return (
    <div className="space-y-5">
      {/* View heading & export */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            Hazard Reports &amp; Dispatch Log
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Select any row to assign a crew, update status, or log field notes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#475569]" />
          Export CSV
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/60">
            {(['all', 'open', 'dispatched', 'cleared'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {st === 'all' ? 'All Status' : st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | HazardSeverity)}
            className="h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A]"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, street, or issue"
            aria-label="Search hazard reports"
            className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
          />
        </div>
      </div>

      {/* Table + Detail split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={`${selected ? 'xl:col-span-8' : 'xl:col-span-12'} rounded-lg border border-[#E2E8F0] bg-white overflow-hidden`}>
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No hazard reports match your filters.</p>
              <p className="mt-1 text-xs text-[#64748B]">Try clearing a filter or submit a new field report.</p>
              <button
                type="button"
                onClick={onOpenReportModal}
                className="mt-4 h-9 rounded-md bg-[#D9531E] px-4 text-xs font-semibold text-white hover:bg-[#BF4616] cursor-pointer"
              >
                Report Hazard
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                    <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('code')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        ID
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('severity')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        Severity
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Hazard &amp; Location</th>
                    <th className="py-2.5 px-3 hidden md:table-cell whitespace-nowrap">Assigned Unit</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-3 text-right hidden sm:table-cell whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('affected')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        Affected
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Reported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {filtered.map((h) => {
                    const isSelected = h.id === selectedId;
                    return (
                      <tr
                        key={h.id}
                        onClick={() => {
                          setSelectedId(h.id);
                          setUnitDraft(h.assignedUnit || UNITS[0]);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#F0F9FF]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-3 font-mono text-xs tabular-nums font-medium text-[#475569] whitespace-nowrap">
                          {h.code}
                        </td>
                        <td className="py-3 px-3 text-xs font-semibold whitespace-nowrap">
                          <span
                            className={
                              h.severity === 'critical'
                                ? 'text-[#DC2626]'
                                : h.severity === 'high'
                                ? 'text-[#D9531E]'
                                : 'text-[#B45309]'
                            }
                          >
                            {h.severity.charAt(0).toUpperCase() + h.severity.slice(1)}
                          </span>
                        </td>
                        <td className="py-3 px-3 min-w-[220px]">
                          <div className="font-medium text-[#0F172A] leading-snug">{h.title}</div>
                          <div className="text-xs text-[#64748B]">
                            {h.address} · {CATEGORY_LABELS[h.category]}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#475569] hidden md:table-cell whitespace-nowrap">
                          {h.assignedUnit ?? 'Unassigned'}
                        </td>
                        <td className="py-3 px-3 text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              h.status === 'cleared'
                                ? 'text-[#15803D]'
                                : h.status === 'dispatched'
                                ? 'text-[#0369A1]'
                                : 'text-[#0F172A]'
                            }
                          >
                            {h.status.charAt(0).toUpperCase() + h.status.slice(1)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[#0F172A] hidden sm:table-cell">
                          {h.affectedCount}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right font-mono text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                          {h.reportedAt}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Incident Drawer */}
        {selected && (
          <aside className="xl:col-span-4 rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tabular-nums text-[#475569]">
                  {selected.code} · {selected.sector}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close incident detail"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2 className="mt-2 font-display text-lg font-semibold text-[#0F172A] leading-snug">
                {selected.title}
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                {selected.address} · Reported by {selected.reportedBy}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#334155]">{selected.description}</p>
              <button
                type="button"
                onClick={() => onLocateOnMap(selected.id)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#0369A1] hover:underline cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5" />
                Focus on Dispatch Map
              </button>
            </div>

            <div className="p-5 space-y-3 bg-[#F8FAFC]">
              <label htmlFor="unit-assign" className="block text-xs font-semibold text-[#0F172A]">
                Assign &amp; Dispatch Unit
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="unit-assign"
                  value={unitDraft}
                  onChange={(e) => setUnitDraft(e.target.value)}
                  className="h-9 flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A]"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(selected.id, 'dispatched', unitDraft)}
                  className="h-9 rounded-md bg-[#0F172A] px-3.5 text-xs font-medium text-white hover:bg-[#1E293B] cursor-pointer"
                >
                  Dispatch
                </button>
              </div>
              {selected.status !== 'cleared' ? (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(selected.id, 'cleared')}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#15803D] bg-white text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Incident Cleared
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(selected.id, 'open', null)}
                  className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  Reopen Incident
                </button>
              )}
            </div>

            <div className="p-5 space-y-3">
              <div className="text-xs font-semibold text-[#0F172A]">
                Update History ({selected.notes.length})
              </div>
              {selected.notes.length === 0 ? (
                <p className="text-xs text-[#64748B]">No updates logged for this incident.</p>
              ) : (
                <ul className="space-y-2.5 max-h-48 overflow-y-auto">
                  {selected.notes.map((n) => (
                    <li key={n.id} className="text-xs">
                      <div className="flex items-center justify-between text-[#64748B]">
                        <span className="font-semibold text-[#0F172A]">{n.author}</span>
                        <span className="font-mono tabular-nums">{n.timestamp}</span>
                      </div>
                      <p className="mt-0.5 text-[#334155] leading-relaxed">{n.text}</p>
                    </li>
                  ))}
                </ul>
              )}
              <form onSubmit={submitNote} className="space-y-2 pt-1">
                <input
                  type="text"
                  value={noteAuthor}
                  onChange={(e) => setNoteAuthor(e.target.value)}
                  placeholder="Unit or name"
                  aria-label="Note author"
                  className="h-8 w-full rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A]"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add field update..."
                    aria-label="Field update text"
                    className="h-9 flex-1 rounded-md border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="submit"
                    aria-label="Post field update"
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F172A] text-white hover:bg-[#1E293B] cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
