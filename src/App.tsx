/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { DispatchMapView } from './components/DispatchMapView';
import { Header } from './components/Header';
import { IncidentsView } from './components/IncidentsView';
import { MobileNav } from './components/MobileNav';
import { CheckInModal, ReportHazardModal } from './components/Modals';
import { MutualAidView } from './components/MutualAidView';
import { SafetyHubView } from './components/SafetyHubView';
import { SheltersView } from './components/SheltersView';
import { Sidebar } from './components/Sidebar';
import { useEmergencyStore } from './hooks/useEmergencyStore';
import type { AppView } from './types/emergency';

interface ToastState {
  id: number;
  message: string;
  onUndo?: () => void;
}

export default function App() {
  const store = useEmergencyStore();
  const [activeView, setActiveView] = useState<AppView>('map');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedHazardId, setSelectedHazardId] = useState<string | null>(null);
  const [selectedShelterId, setSelectedShelterId] = useState<string | null>(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ x: number; y: number } | null>(null);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setReportModalOpen(false);
        setCheckInModalOpen(false);
        setMobileMenuOpen(false);
        setPickedCoords(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const showToast = (message: string, onUndo?: () => void) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, message, onUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, onUndo ? 5200 : 3200);
  };

  const openHazardsCount = store.hazards.filter((h) => h.status !== 'cleared').length;
  const openAidCount = store.mutualAid.filter((t) => t.status === 'open').length;
  const openSheltersCount = store.shelters.filter((s) => s.status !== 'standby').length;

  const handleSelectView = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLocateShelterOnMap = (shelterId: string) => {
    setSelectedShelterId(shelterId);
    setSelectedHazardId(null);
    setActiveView('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLocateHazardOnMap = (hazardId: string) => {
    setSelectedHazardId(hazardId);
    setSelectedShelterId(null);
    setActiveView('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A]">
      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        openHazardsCount={openHazardsCount}
        openAidCount={openAidCount}
        openSheltersCount={openSheltersCount}
        weather={store.weather}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onResetDemo={() => {
          store.resetDemoData();
          setSelectedHazardId(null);
          setSelectedShelterId(null);
          showToast('Sample scenario restored to initial state.');
        }}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col pb-14 lg:pb-0">
        <Header
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenReportModal={() => {
            setPickedCoords(null);
            setReportModalOpen(true);
          }}
          onOpenCheckInModal={() => setCheckInModalOpen(true)}
        />

        <main
          key={activeView}
          className="view-enter flex-1 w-full max-w-[1380px] mx-auto px-4 py-6 sm:px-6 lg:px-8"
        >
          {activeView === 'map' && (
            <DispatchMapView
              hazards={store.hazards}
              shelters={store.shelters}
              corridors={store.corridors}
              weather={store.weather}
              onUpdateWeather={(w) => {
                store.setWeather(w);
                showToast(`Loaded live conditions for ${w.locationName}.`);
              }}
              selectedHazardId={selectedHazardId}
              selectedShelterId={selectedShelterId}
              onSelectHazard={setSelectedHazardId}
              onSelectShelter={setSelectedShelterId}
              onUpdateHazardStatus={(id, status, unit) => {
                const prev = store.hazards.find((h) => h.id === id);
                store.updateHazardStatus(id, status, unit);
                showToast(
                  status === 'cleared'
                    ? 'Hazard marked cleared.'
                    : status === 'dispatched'
                    ? `Dispatched ${unit || 'unit'} to incident.`
                    : 'Incident reopened.',
                  prev && prev.status !== status
                    ? () => store.updateHazardStatus(id, prev.status, prev.assignedUnit)
                    : undefined
                );
              }}
              onAddHazardNote={store.addHazardNote}
              onUpdateCorridorStatus={store.updateCorridorStatus}
              onRequestReportAt={(coords) => {
                setPickedCoords(coords);
                setReportModalOpen(true);
              }}
              onNavigateView={handleSelectView}
              onNotify={showToast}
            />
          )}

          {activeView === 'shelters' && (
            <SheltersView
              shelters={store.shelters}
              onUpdateOccupancy={(id, delta) => store.updateShelterOccupancy(id, delta, 'delta')}
              onReserveSpot={(shelter) => {
                store.updateShelterOccupancy(shelter.id, 1, 'delta');
                showToast(
                  `1 spot held at ${shelter.name}.`,
                  () => store.updateShelterOccupancy(shelter.id, -1, 'delta')
                );
              }}
              onToggleStandby={(id) => {
                store.toggleShelterStandby(id);
                showToast('Warming center activated and listed as open.');
              }}
              onLocateOnMap={handleLocateShelterOnMap}
            />
          )}

          {activeView === 'incidents' && (
            <IncidentsView
              hazards={store.hazards}
              onUpdateStatus={(id, status, unit) => {
                const prev = store.hazards.find((h) => h.id === id);
                store.updateHazardStatus(id, status, unit);
                showToast(
                  status === 'cleared'
                    ? 'Incident marked cleared.'
                    : status === 'dispatched'
                    ? `Assigned ${unit || 'unit'} and dispatched.`
                    : 'Incident reopened.',
                  prev && prev.status !== status
                    ? () => store.updateHazardStatus(id, prev.status, prev.assignedUnit)
                    : undefined
                );
              }}
              onAddNote={store.addHazardNote}
              onLocateOnMap={handleLocateHazardOnMap}
              onOpenReportModal={() => {
                setPickedCoords(null);
                setReportModalOpen(true);
              }}
            />
          )}

          {activeView === 'aid' && (
            <MutualAidView
              tasks={store.mutualAid}
              checkIns={store.checkIns}
              onAddTask={(input) => {
                store.addMutualAidTask(input);
                showToast('Help request posted to the community board.');
              }}
              onClaimTask={(id, volunteer) => {
                store.claimMutualAidTask(id, volunteer);
                showToast(`Assigned to ${volunteer}. Thank you for helping.`);
              }}
              onCompleteTask={(id) => {
                store.completeMutualAidTask(id);
                showToast('Mutual aid task marked completed.');
              }}
              onReopenTask={(id) => {
                store.reopenMutualAidTask(id);
                showToast('Request returned to open board.');
              }}
              onOpenCheckInModal={() => setCheckInModalOpen(true)}
            />
          )}

          {activeView === 'safety' && (
            <SafetyHubView
              checklist={store.checklist}
              weather={store.weather}
              onToggleChecklist={store.toggleChecklistItem}
              onResetChecklist={() => {
                store.resetChecklist();
                showToast('Checklist cleared.');
              }}
            />
          )}
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white px-4 py-4 sm:px-6 lg:px-8">
          <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>
              Frostline · Community Winter Emergency Coordination (Sample municipal data; live city weather via Open-Meteo)
            </span>
            <span>
              Built for Hackstead: Winterfest 2026
            </span>
          </div>
        </footer>
      </div>

      <MobileNav activeView={activeView} onSelectView={handleSelectView} />

      {/* Modals */}
      <ReportHazardModal
        open={reportModalOpen}
        onClose={() => {
          setReportModalOpen(false);
          setPickedCoords(null);
        }}
        pickedCoords={pickedCoords}
        onSubmit={(input) => {
          const created = store.addHazard(input);
          setSelectedHazardId(created.id);
          setSelectedShelterId(null);
          setActiveView('map');
          showToast(`Reported ${created.code} on the dispatch map.`);
        }}
      />

      <CheckInModal
        open={checkInModalOpen}
        onClose={() => setCheckInModalOpen(false)}
        onSubmit={(input) => {
          store.addCheckIn(input);
          showToast(
            input.status === 'needs_help'
              ? 'Check-in logged and urgent welfare check posted to Neighbor Aid.'
              : 'Safety check-in posted.'
          );
        }}
      />

      {/* Interactive toast notification with optional one-click Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 right-4 lg:right-5 left-4 sm:left-auto z-50 flex items-center justify-between gap-3 rounded-md border border-[#334155] bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          <span className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-[#4ADE80] shrink-0" />
            <span className="truncate">{toast.message}</span>
          </span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#FDBA74] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
