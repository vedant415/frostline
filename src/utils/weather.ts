import type { ForecastPoint, WeatherConditions } from '../types/emergency';

export function fahrenheitToCelsius(tempF: number): number {
  return ((tempF - 32) * 5) / 9;
}

export function celsiusToFahrenheit(tempC: number): number {
  return (tempC * 9) / 5 + 32;
}

export function mphToKph(mph: number): number {
  return mph * 1.60934;
}

/**
 * Official National Weather Service (NWS) Wind Chill Temperature Index.
 * Valid strictly when air temperature <= 50°F and wind speed > 3 mph.
 */
export function calculateWindChillF(tempF: number, windMph: number): number {
  if (tempF > 50 || windMph <= 3) {
    return Math.round(tempF);
  }
  const wc =
    35.74 +
    0.6215 * tempF -
    35.75 * Math.pow(windMph, 0.16) +
    0.4275 * tempF * Math.pow(windMph, 0.16);
  return Math.round(wc);
}

export interface FrostbiteAssessment {
  level: 'Low Risk' | 'Advisory' | 'Warning' | 'Danger' | 'Extreme';
  colorClass: string;
  timeToFrostbite: string;
  guidance: string;
}

export function getFrostbiteRisk(windChillF: number): FrostbiteAssessment {
  if (windChillF <= -60) {
    return {
      level: 'Extreme',
      colorClass: 'text-[#B91C1C]',
      timeToFrostbite: 'Under 5 minutes',
      guidance: 'Life-threatening cold. Remain indoors; cover all skin if stepping outside for rescue.',
    };
  }
  if (windChillF <= -35) {
    return {
      level: 'Danger',
      colorClass: 'text-[#DC2626]',
      timeToFrostbite: '5 to 10 minutes',
      guidance: 'Exposed skin freezes rapidly. Limit outdoor response shifts and rotate crews indoors.',
    };
  }
  if (windChillF <= -18) {
    return {
      level: 'Warning',
      colorClass: 'text-[#D9531E]',
      timeToFrostbite: '15 to 30 minutes',
      guidance: 'Wear insulated face mask, waterproof mittens, and windproof outer layers.',
    };
  }
  if (windChillF <= 0) {
    return {
      level: 'Advisory',
      colorClass: 'text-[#B45309]',
      timeToFrostbite: '30 to 60 minutes',
      guidance: 'Cold exposure builds quickly during prolonged travel or shoveling. Take warm breaks.',
    };
  }
  return {
    level: 'Low Risk',
    colorClass: 'text-[#15803D]',
    timeToFrostbite: 'Over 60 minutes',
    guidance: 'Standard layered winter clothing recommended. Watch for wet gloves or damp base layers.',
  };
}

export function buildScenarioForecast(): ForecastPoint[] {
  const raw = [
    { hourLabel: 'Now', tempF: 4, windMph: 28, snowfallIn: 1.8 },
    { hourLabel: '02:00', tempF: 2, windMph: 32, snowfallIn: 2.1 },
    { hourLabel: '03:00', tempF: -1, windMph: 38, snowfallIn: 2.4 },
    { hourLabel: '04:00', tempF: -3, windMph: 41, snowfallIn: 2.0 },
    { hourLabel: '05:00', tempF: -4, windMph: 37, snowfallIn: 1.6 },
    { hourLabel: '06:00', tempF: -2, windMph: 31, snowfallIn: 1.2 },
    { hourLabel: '07:00', tempF: 1, windMph: 26, snowfallIn: 0.8 },
    { hourLabel: '08:00', tempF: 4, windMph: 22, snowfallIn: 0.5 },
    { hourLabel: '09:00', tempF: 7, windMph: 18, snowfallIn: 0.3 },
    { hourLabel: '10:00', tempF: 11, windMph: 15, snowfallIn: 0.1 },
    { hourLabel: '11:00', tempF: 14, windMph: 12, snowfallIn: 0.0 },
    { hourLabel: '12:00', tempF: 16, windMph: 11, snowfallIn: 0.0 },
  ];
  return raw.map((p) => ({
    ...p,
    windChillF: calculateWindChillF(p.tempF, p.windMph),
  }));
}

interface GeoResult {
  name: string;
  admin1?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
}

/**
 * Fetches live winter weather conditions and a 12-hour hourly forecast
 * from Open-Meteo (no API key required).
 */
export async function searchCityAndWeather(query: string): Promise<WeatherConditions> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Enter a city name or postal area to look up live conditions.');
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=1&language=en&format=json`,
      { signal: controller.signal }
    );
    if (!geoRes.ok) {
      throw new Error('Could not reach the weather lookup service.');
    }
    const geoData = (await geoRes.json()) as { results?: GeoResult[] };
    const match = geoData.results?.[0];
    if (!match) {
      throw new Error(`No location matched "${trimmed}". Try a nearby city name.`);
    }

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${match.latitude}&longitude=${match.longitude}&current=temperature_2m,wind_speed_10m,snowfall,weather_code&hourly=temperature_2m,wind_speed_10m,snowfall,visibility&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&forecast_hours=12&timezone=auto`,
      { signal: controller.signal }
    );
    if (!wxRes.ok) {
      throw new Error('Weather data is temporarily unavailable.');
    }
    const wxData = (await wxRes.json()) as {
      current?: {
        temperature_2m: number;
        wind_speed_10m: number;
        snowfall: number;
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        wind_speed_10m?: number[];
        snowfall?: number[];
        visibility?: number[];
      };
    };

    const tempF = Math.round(wxData.current?.temperature_2m ?? 20);
    const windMph = Math.round(wxData.current?.wind_speed_10m ?? 10);
    const snowfallInHr = Number((wxData.current?.snowfall ?? 0).toFixed(2));
    const visMeters = wxData.hourly?.visibility?.[0] ?? 10000;
    const visibilityMi = Number(Math.min(10, Math.max(0.1, visMeters / 1609.34)).toFixed(1));
    const wc = calculateWindChillF(tempF, windMph);

    const times = wxData.hourly?.time ?? [];
    const temps = wxData.hourly?.temperature_2m ?? [];
    const winds = wxData.hourly?.wind_speed_10m ?? [];
    const snows = wxData.hourly?.snowfall ?? [];

    const forecast: ForecastPoint[] = times.slice(0, 12).map((t, i) => {
      const hTemp = Math.round(temps[i] ?? tempF);
      const hWind = Math.round(winds[i] ?? windMph);
      const hSnow = Number((snows[i] ?? 0).toFixed(2));
      const hhmm = t.includes('T') ? t.split('T')[1].slice(0, 5) : `+${i}h`;
      return {
        hourLabel: i === 0 ? 'Now' : hhmm,
        tempF: hTemp,
        windMph: hWind,
        windChillF: calculateWindChillF(hTemp, hWind),
        snowfallIn: hSnow,
      };
    });

    let alertTitle = 'Active Weather Watch';
    let alertSummary = 'Live conditions loaded from Open-Meteo. Monitor local emergency broadcasts for road closures.';
    if (wc <= -18 || (snowfallInHr >= 1 && windMph >= 25)) {
      alertTitle = 'Extreme Cold & Blowing Snow';
      alertSummary = `Wind chill near ${wc}°F creates frostbite risk in under 30 minutes. Avoid non-essential travel.`;
    } else if (snowfallInHr >= 0.2) {
      alertTitle = 'Active Snowfall Conditions';
      alertSummary = 'Reduced visibility and slick pavement reported. Allow extra stopping distance on bridges.';
    } else if (tempF <= 32) {
      alertTitle = 'Freezing Temperatures';
      alertSummary = 'Refreezing meltwater may form black ice on shaded roads, steps, and overpasses.';
    }

    const labelParts = [match.name, match.admin1 || match.country_code].filter(Boolean);
    return {
      locationName: labelParts.join(', '),
      source: 'live',
      tempF,
      windMph,
      snowfallInHr,
      visibilityMi,
      alertTitle,
      alertSummary,
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      lat: match.latitude,
      lon: match.longitude,
      forecast: forecast.length >= 4 ? forecast : buildScenarioForecast(),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Weather lookup timed out. Showing current scenario data instead.');
    }
    throw err instanceof Error ? err : new Error('Unable to load live weather right now.');
  } finally {
    window.clearTimeout(timeout);
  }
}
