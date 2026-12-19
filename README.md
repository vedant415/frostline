# Frostline

**Winter emergency coordination for individuals, communities, and first responders.**

Built for **Hackstead: Winterfest 2026** (Theme: *Winter Emergency Services*).

![Municipal snowplow and winter response crew clearing a snowy avenue at dusk](src/assets/images/winter_response_truck_1797671454169.jpg)

---

## Overview

Severe winter storms hit everyone at once—residents lose heat and cell reception, shelters fill unevenly, and plows must prioritize roads around downed power lines. **Frostline** brings together live routing, shelter capacity tracking, hazard dispatch, neighbor mutual aid, and offline cold-weather rescue tools in one fast, mobile-friendly web application.

## Key Features

### Dispatch Map & Live Safe-Shelter Routing
- **Dijkstra Safe-Route Planner:** Calculates the safest route from any starting sector to the nearest eligible open warming center (filterable by **Pets**, **Accessible**, and **Medical** needs), actively avoiding impassable corridors and downed power lines.
- **Interactive Plow Corridor Controls:** Click any road on the map to update its status (`Cleared`, `Plowing`, or `Closed`) and watch the highlighted safe route recalculate immediately.
- **Dynamic Power Outage Zones:** Active downed power-line incidents shade outage zones directly on the map and clear automatically once marked resolved.
- **Drop-Pin Hazard Reporting & Undo Toasts:** Pan/zoom the vector map, inspect tooltips, click anywhere to pin a new hazard, and undo status changes in one tap.
- **Live City Weather & 12-Hour Outlook:** Search any real city using Open-Meteo's keyless weather and geocoding APIs to view current wind chill, frostbite risk, and an interactive 12-hour temperature, wind chill, and snowfall curve.

### Warming Centers Directory
- Searchable, filterable directory (`Open Now`, `Accessible`, `Pets Allowed`, `Backup Power`) sorted by **Closest** or **Most Open Beds**.
- Live capacity bars, one-tap **Heading Here** spot holding, staff occupancy controls (`-` / `+`), standby site activation, and direct **Show on map** links.

### Hazard Reports & Dispatch Log
- High-density sortable table (ID, severity, status, affected count, timestamp) with live search and filters.
- Side inspector drawer for assigning response units, logging timestamped field notes, marking incidents cleared, and exporting the filtered log as **CSV**.

### Neighbor Mutual Aid & Check-Ins
- Community request board for snow shoveling, welfare checks, supply deliveries, jump-starts, and blankets/firewood.
- Household **"I Am Safe"** check-ins with power status; marking **"Need Assistance"** automatically posts an urgent welfare check to the Mutual Aid board.

### Safety Hub & Offline Rescue Toolkit
- **Official NWS Wind Chill & Frostbite Calculator** (°F/°C toggle, frostbite time-to-exposure guidance).
- **Hypothermia & Frostbite Symptom Check** with immediate first-aid guidance and 911 escalation alerts.
- **Stranded & Low-Signal Rescue Toolkit:** Browser-native dual-tone **3-blast rescue whistle** (Web Audio API), opt-in full-screen **Morse SOS beacon** (`Esc` to exit), and a **<160-character SMS distress composer** with optional device GPS lookup.
- **Persistent 72-Hour Readiness Checklist**, emergency phone directory, and NOAA/municipal radio frequencies formatted for printing (`Print Offline Reference`).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling:** Tailwind CSS v4 (`Bricolage Grotesque`, `Public Sans`, `IBM Plex Mono`)
- **Icons:** Lucide React
- **Weather Data:** [Open-Meteo](https://open-meteo.com/) (free, keyless geocoding & forecast API)
- **Routing & Audio:** Custom client-side Dijkstra graph routing (`src/utils/routing.ts`) and Web Audio API whistle synthesis (`src/components/RescueBeaconPanel.tsx`)
- **Persistence:** Browser `localStorage` (no account or database required to run locally)

---

## Project Structure

```text
├── .github/ISSUE_TEMPLATE/   # Bug report & feature request templates
├── src/
│   ├── assets/images/        # Local bundled editorial photography
│   ├── components/
│   │   ├── DispatchMapView.tsx    # Interactive GIS map, routing, outages & inspector
│   │   ├── ForecastChart.tsx      # 12-hour SVG temperature/wind chill/snowfall chart
│   │   ├── Header.tsx             # Single-row contextual header & primary actions
│   │   ├── IncidentsView.tsx      # Sortable hazard log table, drawer & CSV export
│   │   ├── MobileNav.tsx          # Thumb-friendly mobile bottom navigation bar
│   │   ├── Modals.tsx             # Report hazard & household check-in modals
│   │   ├── MutualAidView.tsx      # Peer-to-peer aid board & check-in ledger
│   │   ├── RescueBeaconPanel.tsx  # 3-blast whistle, Morse SOS & SMS composer
│   │   ├── ResilientImage.tsx     # Graceful fallback image wrapper
│   │   ├── SafetyHubView.tsx      # Wind chill, triage, checklist & emergency contacts
│   │   ├── SheltersView.tsx       # Warming centers directory & occupancy controls
│   │   └── Sidebar.tsx            # Desktop rail & mobile drawer navigation
│   ├── data/seedData.ts      # Sample Northridge County storm scenario
│   ├── hooks/useEmergencyStore.ts # localStorage-backed state management
│   ├── types/emergency.ts    # TypeScript domain interfaces
│   ├── utils/routing.ts      # Dijkstra safe-shelter routing algorithm
│   ├── utils/weather.ts      # NWS wind chill formula & Open-Meteo integration
│   ├── App.tsx               # App shell, navigation & undo toast notifications
│   ├── index.css             # Tailwind v4 theme tokens & print/motion styles
│   └── main.tsx              # Application entry point
├── CONTRIBUTING.md
├── LICENSE                   # Apache-2.0
└── package.json
```

---

## Running Locally

Requirements: **Node.js 18+**

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build for production
npm run build
```

No API keys are required to run Frostline. `.env.example` is included solely for optional runtime configuration.

---

## Data & Privacy Notice

- The default **Northridge County** incidents, warming centers, plow corridors, mutual aid tasks, and household check-ins are a **fictional sample scenario** so reviewers can explore every feature immediately.
- All edits and checklist progress stay inside your browser's `localStorage`; you can restore the initial scenario anytime with **Reset data** in the sidebar.
- Live weather lookups query Open-Meteo directly from your browser when you submit a city name.

---

## Hackathon Submission Checklist

> Replace the placeholders below before submitting on Devpost.

- **Live App URL:** `<ADD_YOUR_PUBLISHED_URL>`
- **Demo Video (3–5 min):** `<ADD_YOUR_VIDEO_URL>`
- **Tools & AI Disclosure:** `<Describe which tools/AI assistants you used and what you wrote/customized yourself>`
- **What I Learned:** `<Share 2–3 sentences about what you learned building Frostline>`

---

## License

Licensed under the [Apache License 2.0](LICENSE).
