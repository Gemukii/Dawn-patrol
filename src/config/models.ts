import type { WeatherModel } from "@/lib/types";

/**
 * Open-Meteo models compared side by side, in display order.
 * Météo-France comes first: it has the highest resolution over the Alps.
 *
 * Safe to import from client components: no server-only code here.
 */
export const WEATHER_MODELS: readonly WeatherModel[] = [
  {
    id: "meteofrance_seamless",
    shortName: "AROME",
    name: "Météo-France AROME/ARPEGE",
  },
  { id: "icon_seamless", shortName: "ICON", name: "DWD ICON" },
  // IFS HRES at 9 km, open data on Open-Meteo since October 2025.
  { id: "ecmwf_ifs", shortName: "ECMWF", name: "ECMWF IFS" },
];
