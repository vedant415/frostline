import { useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, UserCheck, X } from 'lucide-react';
import type { MutualAidTask, SafetyCheckIn } from '../types/emergency';

interface MutualAidViewProps {
  tasks: MutualAidTask[];
  checkIns: SafetyCheckIn[];
  onAddTask: (input: {
    title: string;
    category: MutualAidTask['category'];
    urgency: MutualAidTask['urgency'];
    neighborhood: string;
    crossStreet: string;
    requester: string;
    details: string;
  }) => void;
  onClaimTask: (id: string, volunteerName: string) => void;
  onCompleteTask: (id: string) => void;
  onReopenTask: (id: string) => void;
  onOpenCheckInModal: () => void;
}

const CATEGORIES: MutualAidTask['category'][] = [
  'Snow Shoveling',
  'Welfare Check',
  'Supply Delivery',
  'Jump Start',
  'Firewood & Blankets',
];

const NEIGHBORHOODS = ['Central', 'North End', 'Northwest', 'Eastside', 'Westgate', 'Southside', 'Lakeside'];

export function MutualAidView({
  tasks,
  checkIns,
  onAddTask,
  onClaimTask,
  onCompleteTask,
  onReopenTask,
  onOpenCheckInModal,
}: MutualAidViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | MutualAidTask['status']>('all');
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [volunteerName, setVolunteerName] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MutualAidTask['category']>('Snow Shoveling');
  const [urgency, setUrgency] = useState<MutualAidTask['urgency']>('standard');
  const [neighborhood, setNeighborhood] = useState('Central');
  const [crossStreet, setCrossStreet] = useState('');
  const [requester, setRequester] = useState('');
  const [details, setDetails] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = tasks.filter((t) => statusFilter === 'all' || t.status === statusFilter);
  const openCount = tasks.filter((t) => t.status === 'open').length;
  const claimedCount = tasks.filter((t) => t.status === 'claimed').length;
  const needsHelpCount = checkIns.filter((c) => c.status === 'needs_help').length;

  const handleNewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !crossStreet.trim()) {
      setFormError('Add a short request title and nearest cross street.');
      return;
    }
    onAddTask({ title, category, urgency, neighborhood, crossStreet, requester, details });
    setTitle('');
    setCrossStreet('');
    setRequester('');
    setDetails('');
    setFormError('');
    setShowNewForm(false);
  };

  const handleConfirmClaim = (e: FormEvent, taskId: string) => {
    e.preventDefault();
    onClaimTask(taskId, volunteerName || 'Neighbor Volunteer');
    setClaimingId(null);
    setVolunteerName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            Neighbor Mutual Aid &amp; Check-Ins
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {openCount} open requests · {claimedCount} claimed by volunteers · {checkIns.length} household check-ins ({needsHelpCount} needing help)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#0F172A] px-4 text-sm font-medium text-white hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showNewForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showNewForm ? 'Close Form' : 'Post Help Request'}
        </button>
      </div>

      {/* Inline collapsible request form */}
      {showNewForm && (
        <form
          onSubmit={handleNewSubmit}
          className="rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            Ask Neighbors for Assistance
          </h2>
          {formError && (
            <p className="text-sm text-[#DC2626]">{formError}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="aid-title" className="block text-sm font-medium text-[#0F172A] mb-1">
                What help is needed?
              </label>
              <input
                id="aid-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Shovel front porch steps before nurse visit"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label htmlFor="aid-cat" className="block text-sm font-medium text-[#0F172A] mb-1">
                Category
              </label>
              <select
                id="aid-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MutualAidTask['category'])}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="aid-urg" className="block text-sm font-medium text-[#0F172A] mb-1">
                Priority
              </label>
              <select
                id="aid-urg"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as MutualAidTask['urgency'])}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                <option value="standard">Standard (Today / Tomorrow)</option>
                <option value="urgent">Urgent (Medical / Heat / Safety)</option>
              </select>
            </div>
            <div>
              <label htmlFor="aid-hood" className="block text-sm font-medium text-[#0F172A] mb-1">
                Neighborhood
              </label>
              <select
                id="aid-hood"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A]"
              >
                {NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="aid-street" className="block text-sm font-medium text-[#0F172A] mb-1">
                Nearest cross street
              </label>
              <input
                id="aid-street"
                type="text"
                value={crossStreet}
                onChange={(e) => setCrossStreet(e.target.value)}
                placeholder="e.g., Elm St & 4th Ave"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label htmlFor="aid-req" className="block text-sm font-medium text-[#0F172A] mb-1">
                Your name
              </label>
              <input
                id="aid-req"
                type="text"
                value={requester}
                onChange={(e) => setRequester(e.target.value)}
                placeholder="Name or initials"
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
            <div>
              <label htmlFor="aid-det" className="block text-sm font-medium text-[#0F172A] mb-1">
                Helpful details
              </label>
              <input
                id="aid-det"
                type="text"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Timing, access note, tools available..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="h-9 rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-medium text-[#0F172A] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-md bg-[#D9531E] px-5 text-xs font-semibold text-white hover:bg-[#BF4616] cursor-pointer"
            >
              Publish Request
            </button>
          </div>
        </form>
      )}

      {/* Two-column layout: Help board + Check-In log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/60 w-fit">
            {(['all', 'open', 'claimed', 'completed'] as const).map((st) => (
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
                {st === 'all' ? 'All Requests' : st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                No mutual aid requests in this view.
              </div>
            ) : (
              filtered.map((task) => (
                <article key={task.id} className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#64748B]">
                      <span
                        className={`font-semibold ${
                          task.status === 'completed'
                            ? 'text-[#15803D]'
                            : task.urgency === 'urgent'
                            ? 'text-[#DC2626]'
                            : 'text-[#0369A1]'
                        }`}
                      >
                        {task.status === 'completed'
                          ? 'Completed'
                          : task.urgency === 'urgent'
                          ? 'Urgent'
                          : 'Standard'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.neighborhood}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[#64748B]">{task.postedAt}</span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-[#0F172A]">
                    {task.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#475569]">
                    {task.details}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="text-xs text-[#64748B]">
                      Near <span className="text-[#0F172A]">{task.crossStreet}</span> · Requested by{' '}
                      <span className="text-[#0F172A]">{task.requester}</span>
                      {task.volunteerName && (
                        <>
                          {' '}· Volunteer: <span className="font-semibold text-[#15803D]">{task.volunteerName}</span>
                        </>
                      )}
                    </div>

                    {task.status === 'open' && claimingId !== task.id && (
                      <button
                        type="button"
                        onClick={() => setClaimingId(task.id)}
                        className="h-8 rounded-md bg-[#0F172A] px-3.5 text-xs font-medium text-white hover:bg-[#1E293B] cursor-pointer"
                      >
                        Offer Help
                      </button>
                    )}

                    {task.status === 'claimed' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onReopenTask(task.id)}
                          className="h-8 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs text-[#475569] hover:text-[#0F172A] cursor-pointer"
                        >
                          Release
                        </button>
                        <button
                          type="button"
                          onClick={() => onCompleteTask(task.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-[#15803D] bg-white px-3 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Done
                        </button>
                      </div>
                    )}
                  </div>

                  {claimingId === task.id && (
                    <form
                      onSubmit={(e) => handleConfirmClaim(e, task.id)}
                      className="mt-2 flex flex-col sm:flex-row sm:items-center gap-2 border-t border-[#E2E8F0] pt-3"
                    >
                      <input
                        type="text"
                        value={volunteerName}
                        onChange={(e) => setVolunteerName(e.target.value)}
                        placeholder="Your name so the neighbor knows who is coming"
                        aria-label="Volunteer name"
                        autoFocus
                        className="h-9 flex-1 rounded-md border border-[#CBD5E1] px-3 text-xs text-[#0F172A]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setClaimingId(null)}
                          className="h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs text-[#475569] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="h-9 rounded-md bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534] cursor-pointer"
                        >
                          Confirm Volunteer
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              ))
            )}
          </div>
        </section>

        {/* Household Check-In Log */}
        <section className="xl:col-span-4 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Household Check-Ins
            </h2>
            <button
              type="button"
              onClick={onOpenCheckInModal}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1] hover:underline cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Log yours
            </button>
          </div>
          <ul className="divide-y divide-[#E2E8F0] max-h-[540px] overflow-y-auto">
            {checkIns.map((ci) => (
              <li key={ci.id} className="px-5 py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      ci.status === 'needs_help' ? 'text-[#DC2626]' : 'text-[#15803D]'
                    }`}
                  >
                    {ci.status === 'needs_help' ? 'Needs Help' : 'Safe'}
                  </span>
                  <span className="font-mono tabular-nums text-[#64748B]">{ci.checkedInAt}</span>
                </div>
                <div className="text-sm font-medium text-[#0F172A]">{ci.household}</div>
                <div className="text-xs text-[#64748B]">
                  {ci.neighborhood} · {ci.peopleCount} {ci.peopleCount === 1 ? 'person' : 'people'} · Power:{' '}
                  {ci.powerStatus === 'on'
                    ? 'On'
                    : ci.powerStatus === 'out'
                    ? 'Out'
                    : 'Generator'}
                </div>
                {ci.note && (
                  <p className="text-xs leading-relaxed text-[#475569]">{ci.note}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
