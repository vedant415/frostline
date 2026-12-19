import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_CHECKINS,
  INITIAL_CHECKLIST,
  INITIAL_HAZARDS,
  INITIAL_MUTUAL_AID,
  INITIAL_PLOW_CORRIDORS,
  INITIAL_SHELTERS,
  INITIAL_WEATHER,
} from '../data/seedData';
import type {
  ChecklistItem,
  HazardCategory,
  HazardReport,
  HazardSeverity,
  HazardStatus,
  MutualAidTask,
  PlowCorridor,
  SafetyCheckIn,
  WarmingCenter,
  WeatherConditions,
} from '../types/emergency';

const STORAGE_KEY = 'frostline_state_v1';

interface PersistedState {
  hazards: HazardReport[];
  shelters: WarmingCenter[];
  corridors: PlowCorridor[];
  mutualAid: MutualAidTask[];
  checkIns: SafetyCheckIn[];
  checklist: ChecklistItem[];
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      throw new Error('empty');
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      hazards: Array.isArray(parsed.hazards) ? parsed.hazards : INITIAL_HAZARDS,
      shelters: Array.isArray(parsed.shelters) ? parsed.shelters : INITIAL_SHELTERS,
      corridors: Array.isArray(parsed.corridors) ? parsed.corridors : INITIAL_PLOW_CORRIDORS,
      mutualAid: Array.isArray(parsed.mutualAid) ? parsed.mutualAid : INITIAL_MUTUAL_AID,
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : INITIAL_CHECKINS,
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : INITIAL_CHECKLIST,
    };
  } catch {
    return {
      hazards: INITIAL_HAZARDS,
      shelters: INITIAL_SHELTERS,
      corridors: INITIAL_PLOW_CORRIDORS,
      mutualAid: INITIAL_MUTUAL_AID,
      checkIns: INITIAL_CHECKINS,
      checklist: INITIAL_CHECKLIST,
    };
  }
}

function nowTimeString(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function useEmergencyStore() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [weather, setWeather] = useState<WeatherConditions>(INITIAL_WEATHER);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts.
    }
  }, [state]);

  const addHazard = useCallback(
    (input: {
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
    }): HazardReport => {
      const nextNum = 417 + state.hazards.length;
      const newReport: HazardReport = {
        id: `hz-${Date.now()}`,
        code: `FR-${nextNum}`,
        title: input.title.trim(),
        category: input.category,
        severity: input.severity,
        status: 'open',
        address: input.address.trim(),
        sector: input.sector,
        mapX: input.mapX ?? 300 + Math.round(Math.random() * 420),
        mapY: input.mapY ?? 180 + Math.round(Math.random() * 280),
        reportedBy: input.reportedBy.trim() || 'Community Member',
        reportedAt: nowTimeString(),
        updatedAt: nowTimeString(),
        assignedUnit: null,
        affectedCount: Math.max(0, Number.isFinite(input.affectedCount) ? input.affectedCount : 0),
        description: input.description.trim() || 'No additional field details provided.',
        notes: [],
      };
      setState((prev) => ({
        ...prev,
        hazards: [newReport, ...prev.hazards],
      }));
      return newReport;
    },
    [state.hazards.length]
  );

  const updateHazardStatus = useCallback((id: string, status: HazardStatus, assignedUnit?: string | null) => {
    setState((prev) => ({
      ...prev,
      hazards: prev.hazards.map((h) => {
        if (h.id !== id) return h;
        const unit = assignedUnit !== undefined ? assignedUnit : h.assignedUnit;
        const noteText =
          status === 'cleared'
            ? 'Incident marked cleared and reopened to traffic/public.'
            : status === 'dispatched'
            ? `Status updated to Dispatched${unit ? ` (${unit})` : ''}.`
            : 'Reopened for dispatch assignment.';
        return {
          ...h,
          status,
          assignedUnit: unit,
          updatedAt: nowTimeString(),
          notes: [
            ...h.notes,
            { id: `n-${Date.now()}`, author: 'Coordinator', text: noteText, timestamp: nowTimeString() },
          ],
        };
      }),
    }));
  }, []);

  const addHazardNote = useCallback((id: string, author: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      hazards: prev.hazards.map((h) => {
        if (h.id !== id) return h;
        return {
          ...h,
          updatedAt: nowTimeString(),
          notes: [
            ...h.notes,
            {
              id: `n-${Date.now()}`,
              author: author.trim() || 'Field Crew',
              text: trimmed,
              timestamp: nowTimeString(),
            },
          ],
        };
      }),
    }));
  }, []);

  const updateShelterOccupancy = useCallback((id: string, deltaOrAbsolute: number, mode: 'delta' | 'set' = 'delta') => {
    setState((prev) => ({
      ...prev,
      shelters: prev.shelters.map((sh) => {
        if (sh.id !== id) return sh;
        const nextOccupied = Math.max(
          0,
          Math.min(sh.capacity, mode === 'delta' ? sh.occupied + deltaOrAbsolute : deltaOrAbsolute)
        );
        const ratio = nextOccupied / Math.max(1, sh.capacity);
        let status: WarmingCenter['status'] = sh.status;
        if (nextOccupied === 0 && sh.status === 'standby') {
          status = 'standby';
        } else if (ratio >= 0.85) {
          status = 'near_full';
        } else {
          status = 'open';
        }
        return {
          ...sh,
          occupied: nextOccupied,
          status,
          lastUpdated: 'Just now',
        };
      }),
    }));
  }, []);

  const toggleShelterStandby = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shelters: prev.shelters.map((sh) => {
        if (sh.id !== id) return sh;
        if (sh.status === 'standby') {
          return { ...sh, status: 'open', hours: 'Open 24 Hours', lastUpdated: 'Just now' };
        }
        return {
          ...sh,
          status: 'standby',
          occupied: 0,
          hours: 'Standby (Ready to Open)',
          lastUpdated: 'Just now',
        };
      }),
    }));
  }, []);

  const addMutualAidTask = useCallback(
    (input: {
      title: string;
      category: MutualAidTask['category'];
      urgency: MutualAidTask['urgency'];
      neighborhood: string;
      crossStreet: string;
      requester: string;
      details: string;
    }) => {
      const task: MutualAidTask = {
        id: `aid-${Date.now()}`,
        title: input.title.trim(),
        category: input.category,
        urgency: input.urgency,
        neighborhood: input.neighborhood,
        crossStreet: input.crossStreet.trim(),
        requester: input.requester.trim() || 'Neighbor',
        postedAt: 'Just now',
        details: input.details.trim(),
        status: 'open',
        volunteerName: null,
        claimedAt: null,
      };
      setState((prev) => ({ ...prev, mutualAid: [task, ...prev.mutualAid] }));
    },
    []
  );

  const claimMutualAidTask = useCallback((id: string, volunteerName: string) => {
    setState((prev) => ({
      ...prev,
      mutualAid: prev.mutualAid.map((t) =>
        t.id === id
          ? {
              ...t,
              status: 'claimed',
              volunteerName: volunteerName.trim() || 'Volunteer',
              claimedAt: 'Just now',
            }
          : t
      ),
    }));
  }, []);

  const completeMutualAidTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mutualAid: prev.mutualAid.map((t) =>
        t.id === id ? { ...t, status: 'completed' } : t
      ),
    }));
  }, []);

  const reopenMutualAidTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mutualAid: prev.mutualAid.map((t) =>
        t.id === id ? { ...t, status: 'open', volunteerName: null, claimedAt: null } : t
      ),
    }));
  }, []);

  const addCheckIn = useCallback(
    (input: {
      household: string;
      neighborhood: string;
      status: 'safe' | 'needs_help';
      powerStatus: 'on' | 'out' | 'generator';
      peopleCount: number;
      note: string;
    }) => {
      const entry: SafetyCheckIn = {
        id: `ci-${Date.now()}`,
        household: input.household.trim(),
        neighborhood: input.neighborhood,
        status: input.status,
        powerStatus: input.powerStatus,
        peopleCount: Math.max(1, input.peopleCount),
        note: input.note.trim() || 'No additional notes.',
        checkedInAt: nowTimeString(),
      };
      setState((prev) => ({
        ...prev,
        checkIns: [entry, ...prev.checkIns],
      }));

      // Automatically surface urgent check-ins on the Mutual Aid board
      if (input.status === 'needs_help') {
        const autoTask: MutualAidTask = {
          id: `aid-ci-${Date.now()}`,
          title: `Welfare check requested: ${entry.household}`,
          category: 'Welfare Check',
          urgency: 'urgent',
          neighborhood: entry.neighborhood,
          crossStreet: 'See check-in note',
          requester: entry.household,
          postedAt: 'Just now',
          details: entry.note,
          status: 'open',
          volunteerName: null,
          claimedAt: null,
        };
        setState((prev) => ({ ...prev, mutualAid: [autoTask, ...prev.mutualAid] }));
      }
    },
    []
  );

  const toggleChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  }, []);

  const resetChecklist = useCallback(() => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) => ({ ...item, checked: false })),
    }));
  }, []);

  const updateCorridorStatus = useCallback(
    (id: string, status: PlowCorridor['status']) => {
      const surfaceByStatus: Record<PlowCorridor['status'], string> = {
        cleared: 'Updated by dispatch · Cleared and passable for emergency & civilian traffic',
        plowing: 'Updated by dispatch · Plow crew actively working corridor',
        impassable: 'Updated by dispatch · Road closed due to heavy drifts or hazard',
      };
      setState((prev) => ({
        ...prev,
        corridors: prev.corridors.map((c) =>
          c.id === id
            ? {
                ...c,
                status,
                lastPass: 'Just now',
                surfaceNote: surfaceByStatus[status],
              }
            : c
        ),
      }));
    },
    []
  );

  const resetDemoData = useCallback(() => {
    const fresh: PersistedState = {
      hazards: INITIAL_HAZARDS,
      shelters: INITIAL_SHELTERS,
      corridors: INITIAL_PLOW_CORRIDORS,
      mutualAid: INITIAL_MUTUAL_AID,
      checkIns: INITIAL_CHECKINS,
      checklist: INITIAL_CHECKLIST,
    };
    setState(fresh);
    setWeather(INITIAL_WEATHER);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    ...state,
    weather,
    setWeather,
    addHazard,
    updateHazardStatus,
    addHazardNote,
    updateShelterOccupancy,
    toggleShelterStandby,
    updateCorridorStatus,
    addMutualAidTask,
    claimMutualAidTask,
    completeMutualAidTask,
    reopenMutualAidTask,
    addCheckIn,
    toggleChecklistItem,
    resetChecklist,
    resetDemoData,
  };
}
