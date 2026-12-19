export type AppView = 'map' | 'shelters' | 'incidents' | 'aid' | 'safety';

export type HazardSeverity = 'critical' | 'high' | 'moderate';

export type HazardStatus = 'open' | 'dispatched' | 'cleared';

export type HazardCategory =
  | 'power_line'
  | 'black_ice'
  | 'stranded_vehicle'
  | 'water_main'
  | 'snowbound_resident'
  | 'blocked_road';

export interface HazardNote {
  id: string;
  author: string;
  text: string;
  timestamp: string;
}

export interface HazardReport {
  id: string;
  code: string;
  title: string;
  category: HazardCategory;
  severity: HazardSeverity;
  status: HazardStatus;
  address: string;
  sector: string;
  mapX: number; // 0..1000 SVG coordinate space
  mapY: number; // 0..640 SVG coordinate space
  reportedBy: string;
  reportedAt: string;
  updatedAt: string;
  assignedUnit: string | null;
  affectedCount: number;
  description: string;
  notes: HazardNote[];
}

export interface WarmingCenter {
  id: string;
  name: string;
  type: 'Community Center' | 'Public Library' | 'High School' | 'Civic Hall' | 'Recreation Center';
  address: string;
  sector: string;
  phone: string;
  hours: string;
  capacity: number;
  occupied: number;
  status: 'open' | 'near_full' | 'standby';
  amenities: Array<'generator' | 'accessible' | 'pets' | 'meals' | 'medical' | 'charging'>;
  transitNote: string;
  mapX: number;
  mapY: number;
  distanceMiles: number;
  lastUpdated: string;
}

export interface PlowCorridor {
  id: string;
  name: string;
  priority: 'Primary' | 'Secondary' | 'Hospital Access';
  status: 'cleared' | 'plowing' | 'impassable';
  lastPass: string;
  surfaceNote: string;
  points: string; // SVG polyline points
}

export interface MutualAidTask {
  id: string;
  title: string;
  category: 'Snow Shoveling' | 'Welfare Check' | 'Supply Delivery' | 'Jump Start' | 'Firewood & Blankets';
  urgency: 'urgent' | 'standard';
  neighborhood: string;
  crossStreet: string;
  requester: string;
  postedAt: string;
  details: string;
  status: 'open' | 'claimed' | 'completed';
  volunteerName: string | null;
  claimedAt: string | null;
}

export interface SafetyCheckIn {
  id: string;
  household: string;
  neighborhood: string;
  status: 'safe' | 'needs_help';
  powerStatus: 'on' | 'out' | 'generator';
  peopleCount: number;
  note: string;
  checkedInAt: string;
}

export interface ChecklistItem {
  id: string;
  group: 'Home Heating' | 'Power Outage Kit' | 'Vehicle Winter Bag' | 'Family Comms';
  label: string;
  detail: string;
  checked: boolean;
}

export interface ForecastPoint {
  hourLabel: string;
  tempF: number;
  windMph: number;
  windChillF: number;
  snowfallIn: number;
}

export interface WeatherConditions {
  locationName: string;
  source: 'scenario' | 'live';
  tempF: number;
  windMph: number;
  snowfallInHr: number;
  visibilityMi: number;
  alertTitle: string;
  alertSummary: string;
  updatedAt: string;
  lat?: number;
  lon?: number;
  forecast: ForecastPoint[];
}
