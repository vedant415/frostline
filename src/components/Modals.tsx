import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/seedData';
import type { HazardCategory, HazardSeverity } from '../types/emergency';

const SECTORS = ['Central', 'North', 'Northwest', 'East', 'West', 'South', 'Southwest', 'Lakeside'];

interface ReportHazardModalProps {
  open: boolean;
  onClose: () => void;
  pickedCoords: { x: number; y: number } | null;
  onSubmit: (data: {
    title: string;
    category: HazardCategory;
    severity: HazardSeverity;
    address: string;
    sector: string;
    reportedBy: string;
    affectedCount: number;
    description: string;
    mapX?: number;
    mapY?: number;
  }) => void;
}

export function ReportHazardModal({
  open,
  onClose,
  pickedCoords,
  onSubmit,
}: ReportHazardModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HazardCategory>('blocked_road');
  const [severity, setSeverity] = useState<HazardSeverity>('high');
  const [address, setAddress] = useState('');
  const [sector, setSector] = useState('Central');
  const [reportedBy, setReportedBy] = useState('');
  const [affectedCount, setAffectedCount] = useState('1');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !address.trim()) {
      setError('Please enter a short summary and the nearest street address or landmark.');
      return;
    }
    onSubmit({
      title,
      category,
      severity,
      address,
      sector,
      reportedBy,
      affectedCount: Number.parseInt(affectedCount, 10) || 0,
      description,
      mapX: pickedCoords?.x,
      mapY: pickedCoords?.y,
    });
    setTitle('');
    setAddress('');
    setDescription('');
    setAffectedCount('1');
    setReportedBy('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-hazard-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#E2E8F0] bg-white shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 id="report-hazard-title" className="font-display text-lg font-semibold text-[#0F172A]">
              Report Winter Hazard
            </h2>
            {pickedCoords && (
              <p className="mt-0.5 font-mono text-xs tabular-nums text-[#0369A1]">
                Pinned map coordinates: Grid {Math.round(pickedCoords.x)}, {Math.round(pickedCoords.y)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <p className="text-xs leading-relaxed text-[#64748B]">
            For immediate life-safety emergencies, call <strong className="text-[#0F172A]">911</strong> first.
            Reports submitted here appear immediately on the dispatch map and incident log.
          </p>

          <div>
            <label htmlFor="hz-title" className="block text-sm font-medium text-[#0F172A] mb-1">
              Hazard summary
            </label>
            <input
              id="hz-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Fallen pine blocking northbound lane"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0369A1]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hz-cat" className="block text-sm font-medium text-[#0F172A] mb-1">
                Category
              </label>
              <select
                id="hz-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as HazardCategory)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hz-sev" className="block text-sm font-medium text-[#0F172A] mb-1">
                Severity
              </label>
              <select
                id="hz-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as HazardSeverity)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="critical">Critical (Immediate life safety)</option>
                <option value="high">High (Road closure or outage)</option>
                <option value="moderate">Moderate (Caution / advisory)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="hz-addr" className="block text-sm font-medium text-[#0F172A] mb-1">
                Address or intersection
              </label>
              <input
                id="hz-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g., 520 Elm St & 6th Ave"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>
            <div>
              <label htmlFor="hz-sector" className="block text-sm font-medium text-[#0F172A] mb-1">
                Sector
              </label>
              <select
                id="hz-sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hz-reporter" className="block text-sm font-medium text-[#0F172A] mb-1">
                Reported by
              </label>
              <input
                id="hz-reporter"
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                placeholder="Your name or unit"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>
            <div>
              <label htmlFor="hz-count" className="block text-sm font-medium text-[#0F172A] mb-1">
                Est. people affected
              </label>
              <input
                id="hz-count"
                type="number"
                min={0}
                value={affectedCount}
                onChange={(e) => setAffectedCount(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hz-desc" className="block text-sm font-medium text-[#0F172A] mb-1">
              Field details
            </label>
            <textarea
              id="hz-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Road conditions, visibility, hazards for responding crews..."
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-md bg-[#D9531E] px-5 text-sm font-semibold text-white hover:bg-[#BF4616] cursor-pointer"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CheckInModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    household: string;
    neighborhood: string;
    status: 'safe' | 'needs_help';
    powerStatus: 'on' | 'out' | 'generator';
    peopleCount: number;
    note: string;
  }) => void;
}

export function CheckInModal({ open, onClose, onSubmit }: CheckInModalProps) {
  const [household, setHousehold] = useState('');
  const [neighborhood, setNeighborhood] = useState('Central');
  const [status, setStatus] = useState<'safe' | 'needs_help'>('safe');
  const [powerStatus, setPowerStatus] = useState<'on' | 'out' | 'generator'>('on');
  const [peopleCount, setPeopleCount] = useState('2');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!household.trim()) {
      setError('Enter your name or household label so neighbors can confirm your status.');
      return;
    }
    onSubmit({
      household,
      neighborhood,
      status,
      powerStatus,
      peopleCount: Number.parseInt(peopleCount, 10) || 1,
      note,
    });
    setHousehold('');
    setNote('');
    setStatus('safe');
    setPeopleCount('2');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <h2 id="checkin-title" className="font-display text-lg font-semibold text-[#0F172A]">
            Household Storm Check-In
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ci-name" className="block text-sm font-medium text-[#0F172A] mb-1">
              Name or household
            </label>
            <input
              id="ci-name"
              type="text"
              value={household}
              onChange={(e) => setHousehold(e.target.value)}
              placeholder="e.g., Alvarez Household"
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="ci-status" className="block text-sm font-medium text-[#0F172A] mb-1">
                Safety status
              </label>
              <select
                id="ci-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'safe' | 'needs_help')}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="safe">Safe &amp; Sheltered</option>
                <option value="needs_help">Need Assistance</option>
              </select>
            </div>
            <div>
              <label htmlFor="ci-power" className="block text-sm font-medium text-[#0F172A] mb-1">
                Power status
              </label>
              <select
                id="ci-power"
                value={powerStatus}
                onChange={(e) => setPowerStatus(e.target.value as 'on' | 'out' | 'generator')}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="on">Grid Power On</option>
                <option value="out">Power Out</option>
                <option value="generator">On Generator</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="ci-hood" className="block text-sm font-medium text-[#0F172A] mb-1">
                Neighborhood
              </label>
              <select
                id="ci-hood"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ci-people" className="block text-sm font-medium text-[#0F172A] mb-1">
                People in home
              </label>
              <input
                id="ci-people"
                type="number"
                min={1}
                max={30}
                value={peopleCount}
                onChange={(e) => setPeopleCount(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ci-note" className="block text-sm font-medium text-[#0F172A] mb-1">
              Status note (optional)
            </label>
            <textarea
              id="ci-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                status === 'needs_help'
                  ? 'Describe supplies, heat, or medical check needed...'
                  : 'Warm, reachable by text, charging available...'
              }
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          {status === 'needs_help' && (
            <p className="text-xs text-[#991B1B]">
              Selecting “Need Assistance” also posts an urgent welfare check on the Neighbor Aid board.
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-md bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B] cursor-pointer"
            >
              Post Check-In
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
