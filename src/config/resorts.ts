import type { Resort } from "@/lib/types";

/**
 * Every resort Dawn Patrol covers. Adding a resort is one new entry here.
 *
 * Coordinates are approximate (resort village for `base`, highest lift
 * arrival for `top`). The altitude is what matters most: Open-Meteo uses it
 * to downscale the forecast to that elevation.
 *
 * Massif IDs follow the numbering of the Météo-France BRA XML specification
 * annex (descriptif_bulletinrisqueavalanche_formatxml_20231026), which lists
 * 12 = Grandes-Rousses and 15 = Oisans.
 */
export const RESORTS: readonly Resort[] = [
  {
    slug: "alpe-dhuez",
    name: "Alpe d'Huez",
    massif: { id: 12, name: "Grandes Rousses" },
    base: {
      label: "Alpe d'Huez village",
      latitude: 45.092,
      longitude: 6.068,
      altitude: 1860,
    },
    top: {
      label: "Pic Blanc",
      latitude: 45.126,
      longitude: 6.112,
      altitude: 3330,
    },
  },
  {
    slug: "les-2-alpes",
    name: "Les 2 Alpes",
    massif: { id: 15, name: "Oisans" },
    base: {
      label: "Les 2 Alpes village",
      latitude: 45.009,
      longitude: 6.123,
      altitude: 1650,
    },
    top: {
      label: "Dôme de la Lauze",
      latitude: 44.996,
      longitude: 6.156,
      altitude: 3600,
    },
  },
];

export function getResort(slug: string): Resort | undefined {
  return RESORTS.find((resort) => resort.slug === slug);
}
