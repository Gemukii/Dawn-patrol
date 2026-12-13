/**
 * Pure parser for the Météo-France avalanche bulletin (BERA / BRA) XML.
 *
 * Follows "Descriptif technique des informations du bulletin avalanche"
 * (Météo-France, version of 2023-10-26). Dates in the XML carry no offset:
 * they are Paris wall-clock times and are converted to ISO instants here.
 * Nothing in this module touches the network or Next.js, so it is unit-tested
 * against the official example in fixtures/bera/.
 */
import { XMLParser } from "fast-xml-parser";

import { TIMEZONE, wallClock } from "@/lib/forecast-parse";
import type {
  Aspect,
  AvalancheBulletin,
  BulletinDanger,
  CompassSide,
  DangerBand,
  DangerLevel,
  DangerSplit,
  FreshSnowDay,
  SnowCover,
  SnowDepthAtAltitude,
} from "@/lib/types";

export type ParseOutcome =
  | { ok: true; data: AvalancheBulletin }
  | { ok: false; kind: "unavailable" | "parse"; message: string };

const ASPECTS: readonly Aspect[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseAttributeValue: false,
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => name === "NIVEAU" || name === "NEIGE24H",
});

type Node = Record<string, unknown>;

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function child(node: Node | null | undefined, name: string): Node | null {
  const value = node?.[name];
  return isNode(value) ? value : null;
}

function attr(node: Node | null | undefined, name: string): string | null {
  const value = node?.[`@_${name}`];
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** Text content of an element, whether it has attributes or not. */
function text(node: Node | null | undefined, name: string): string | null {
  const value = node?.[name];
  const raw = typeof value === "string" ? value : isNode(value) && typeof value["#text"] === "string" ? value["#text"] : null;
  if (raw === null) return null;
  // Keep the forecaster's line breaks, drop the indentation around them.
  const cleaned = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join("\n")
    .trim();
  return cleaned === "" ? null : cleaned;
}

function int(value: string | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

function level(value: string | null): DangerLevel | null {
  const n = int(value);
  return n !== null && n >= 1 && n <= 5 ? (n as DangerLevel) : null;
}

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * "2023-10-25T18:00:00" read as Paris wall-clock time → ISO instant.
 * Null for anything else, including strings that already carry an offset.
 */
export function parisToIso(local: string | null): string | null {
  if (local === null) return null;
  const match = LOCAL_DATE_TIME.exec(local);
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  const asUtc = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s ?? 0));
  // Two passes find the Paris offset for that wall-clock time, DST included.
  let instant = asUtc;
  for (let i = 0; i < 2; i++) {
    const shown = Date.parse(`${wallClock(instant, TIMEZONE)}:00Z`);
    instant = asUtc - (shown - instant);
  }
  return new Date(instant).toISOString();
}

/** "2023-10-24T00:00:00" → "2023-10-24". */
function day(local: string | null): string | null {
  const match = local ? LOCAL_DATE_TIME.exec(local) : null;
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

function band(levelValue: string | null, laterValue: string | null): DangerBand | null {
  const parsed = level(levelValue);
  return parsed === null ? null : { level: parsed, laterLevel: level(laterValue) };
}

const SIDES: Record<string, CompassSide> = { N: "north", S: "south", E: "east", O: "west", W: "west" };

function split(risk: Node, hasSecond: boolean): DangerSplit {
  if (!hasSecond) return { kind: "none" };
  const boundary = int(attr(risk, "ALTITUDE"));
  if (boundary !== null) return { kind: "altitude", boundary };
  const first = SIDES[attr(risk, "LOC1")?.toUpperCase() ?? ""];
  const second = SIDES[attr(risk, "LOC2")?.toUpperCase() ?? ""];
  if (first && second) return { kind: "geographic", first, second };
  return { kind: "none" };
}

function snowLevels(node: Node | null): SnowDepthAtAltitude[] {
  const levels = node?.["NIVEAU"];
  if (!Array.isArray(levels)) return [];
  return levels
    .filter(isNode)
    .map((n) => ({ altitude: int(attr(n, "ALTI")), north: int(attr(n, "N")), south: int(attr(n, "S")) }))
    .filter((n): n is SnowDepthAtAltitude => n.altitude !== null);
}

function snowCover(node: Node | null): SnowCover | null {
  if (!node) return null;
  return {
    date: day(attr(node, "DATE")),
    limitNorth: int(attr(node, "LimiteNord")),
    limitSouth: int(attr(node, "LimiteSud")),
    levels: snowLevels(node),
  };
}

function freshSnow(node: Node | null): AvalancheBulletin["freshSnow"] {
  if (!node) return null;
  const raw = node["NEIGE24H"];
  const days: FreshSnowDay[] = Array.isArray(raw)
    ? raw.filter(isNode).flatMap((n) => {
        const date = day(attr(n, "DATE"));
        return date ? [{ date, min: int(attr(n, "SS24Min")), max: int(attr(n, "SS24Max")) }] : [];
      })
    : [];
  return { altitude: int(attr(node, "ALTITUDESS")), days };
}

/** Parses one bulletin. Never throws. */
export function parseBulletin(xml: string, expectedMassifId?: number): ParseOutcome {
  let doc: unknown;
  try {
    doc = parser.parse(xml);
  } catch (error) {
    return { ok: false, kind: "parse", message: `Invalid XML: ${error instanceof Error ? error.message : String(error)}` };
  }

  const root = isNode(doc) ? child(doc, "BULLETINS_NEIGE_AVALANCHE") : null;
  if (!root) {
    // Out of season the API answers with a short <message> document instead.
    const notice = isNode(doc) ? text(doc, "message") ?? text(doc, "MESSAGE") : null;
    return {
      ok: false,
      kind: "unavailable",
      message: notice ? `No bulletin: ${notice.slice(0, 200)}` : "The response holds no bulletin.",
    };
  }

  const massifId = int(attr(root, "ID"));
  if (massifId === null) return { ok: false, kind: "parse", message: "Bulletin without a massif ID." };
  if (expectedMassifId !== undefined && massifId !== expectedMassifId) {
    return { ok: false, kind: "parse", message: `Asked for massif ${expectedMassifId}, got ${massifId}.` };
  }

  const issuedAt = parisToIso(attr(root, "DATEBULLETIN"));
  const validUntil = parisToIso(attr(root, "DATEVALIDITE") ?? text(root, "DateValidite"));
  if (!issuedAt || !validUntil) return { ok: false, kind: "parse", message: "Bulletin without valid dates." };

  const card = child(root, "CARTOUCHERISQUE");
  const risk = child(card, "RISQUE");
  const first = band(attr(risk, "RISQUE1"), attr(risk, "EVOLURISQUE1"));
  if (!risk || !first) return { ok: false, kind: "parse", message: "Bulletin without a danger level." };
  const second = band(attr(risk, "RISQUE2"), attr(risk, "EVOLURISQUE2"));

  const danger: BulletinDanger = { first, second, split: split(risk, second !== null) };
  const levels = [first.level, first.laterLevel, second?.level, second?.laterLevel].filter(
    (n): n is DangerLevel => typeof n === "number",
  );
  const maxDanger = level(attr(risk, "RISQUEMAXI")) ?? (Math.max(...levels) as DangerLevel);

  const slopes = child(card, "PENTE");
  const exposedAspects = ASPECTS.filter((aspect) => attr(slopes, aspect)?.toLowerCase() === "true");

  const weather = child(root, "METEO");

  return {
    ok: true,
    data: {
      massifId,
      massifName: attr(root, "MASSIF") ?? `Massif ${massifId}`,
      issuedAt,
      validUntil,
      amended: attr(root, "AMENDEMENT")?.toLowerCase() === "true",
      maxDanger,
      danger,
      exposedAspects,
      outlook: { date: day(attr(risk, "DATE_RISQUE_J2")), maxDanger: level(attr(risk, "RISQUEMAXIJ2")) },
      textFr: {
        dangerComment: attr(risk, "COMMENTAIRE"),
        aspectsComment: attr(slopes, "COMMENTAIRE"),
        summary: text(card, "RESUME"),
        naturalAvalanches: text(card, "NATUREL"),
        triggeredAvalanches: text(card, "ACCIDENTEL"),
        snowpackStability: text(child(root, "STABILITE"), "TEXTE"),
        snowQuality: text(child(root, "QUALITE"), "TEXTE"),
        outlook: text(card, "CommentaireRisqueJ2"),
        weather: text(weather, "COMMENTAIRE"),
      },
      snowCover: snowCover(child(root, "ENNEIGEMENT")),
      freshSnow: freshSnow(child(root, "NEIGEFRAICHE")),
    },
  };
}
