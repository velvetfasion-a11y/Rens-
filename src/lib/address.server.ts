import { countryName, isCountryCode } from "@/data/countries";
import type { AddressSuggestion } from "@/lib/address";

/**
 * Address suggestions from Photon (photon.komoot.io), a free OpenStreetMap geocoder with no key.
 * Proxied here so the browser never talks to a third party, we send a proper User-Agent,
 * and repeated searches are answered from memory.
 */
const PHOTON = "https://photon.komoot.io/api";
const USER_AGENT = "rense.se address-suggest/1.0 (hello@rense.se)";
const TTL_MS = 10 * 60 * 1000;
const MAX_CACHE = 500;
const RATE_LIMIT = 40; // searches per IP per minute
const cache = new Map<string, { at: number; value: AddressSuggestion[] }>();
const hits = new Map<string, { start: number; count: number }>();

type PhotonProps = {
  type?: string;
  name?: string;
  street?: string;
  housenumber?: string;
  postcode?: string;
  city?: string;
  district?: string;
  locality?: string;
  county?: string;
  state?: string;
  countrycode?: string;
};

/** Countries that write the number before the street ("12 Rue de Rivoli"). */
const NUMBER_FIRST = new Set("US CA GB IE AU NZ FR SG MY ZA HK IN PH TH LU IL".split(" "));
/** Countries that write "Street, 12". */
const COMMA = new Set("BR ES IT PT AR CL CO".split(" "));

export function allowed(ip: string, now = Date.now()) {
  const entry = hits.get(ip);
  if (!entry || now - entry.start > 60_000) {
    if (hits.size > 2000) hits.clear();
    hits.set(ip, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_LIMIT;
}

/** The house number in what the customer typed, e.g. "Storgatan 1 Kramfors" -> "1". */
export function typedNumber(query: string) {
  const match = query.match(/(?:^|[\s,])(\d{1,4}(?:\s?[A-Za-z](?![A-Za-z]))?(?:[-–/]\d{1,4})?)(?=[\s,]|$)/);
  return match ? match[1].replace(/\s+/g, "").toUpperCase() : "";
}

export function joinStreet(code: string, street: string, number: string) {
  if (!number) return street;
  if (NUMBER_FIRST.has(code)) return `${number} ${street}`;
  if (COMMA.has(code)) return `${street}, ${number}`;
  return `${street} ${number}`;
}

/** Latin letters, digits and common punctuation only. Labels and carriers read these. */
function isLatin(value: string) {
  return !/[^\p{Script=Latin}\p{N}\s.,'’()/-]/u.test(value);
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function firstPostcode(value: string | undefined) {
  return (value ?? "").split(";")[0].trim();
}

function pickCity(p: PhotonProps) {
  // In Sweden Photon puts the admin "… District" in city and the real town in district.
  if (p.city && /distri(c|k)t$/i.test(p.city.trim()) && (p.district || p.locality)) {
    return (p.district ?? p.locality ?? "").trim();
  }
  if (p.city) return p.city.trim();
  const fallback = p.district ?? p.locality ?? p.county ?? "";
  return fallback.replace(/\s+(kommun|municipality|county)$/i, "").trim();
}

export function toSuggestion(feature: { properties?: PhotonProps }, typed: string): AddressSuggestion | null {
  const p = feature.properties;
  if (!p?.countrycode) return null;
  const code = p.countrycode.toUpperCase();
  if (!isCountryCode(code)) return null;
  const type = p.type ?? "";
  if (type !== "house" && type !== "street" && type !== "locality") return null;
  const city = pickCity(p);
  if (!city) return null;

  let line = "";
  let complete = false;
  if (p.street && /^[\d\s-]+$/.test(p.street)) {
    // Japan style: blocks only, "Chiyoda 1-1".
    const blocks = [p.street.trim(), (p.housenumber ?? "").trim()].filter(Boolean).join("-");
    const area = [p.locality, p.district].find((part) => part && isLatin(part)) ?? "";
    line = `${area} ${blocks}`.trim();
    complete = true;
  } else {
    const street = (p.street ?? (type === "street" ? p.name : "") ?? "").trim();
    if (!street) return null;
    const number = (p.housenumber ?? "").trim();
    complete = Boolean(number);
    // Streets come without numbers: keep the number the customer already typed.
    line = joinStreet(code, street, number || typed);
    if (!number && typed) complete = true;
  }
  if (!line) return null;
  return {
    id: `${code}|${line}|${firstPostcode(p.postcode)}|${city}`,
    line,
    postcode: firstPostcode(p.postcode),
    city,
    state: p.state && isLatin(p.state) ? p.state.trim() : "",
    countryCode: code,
    complete,
  };
}

export async function searchAddresses(rawQuery: string, country: string): Promise<AddressSuggestion[]> {
  const query = rawQuery.replace(/\s+/g, " ").trim().slice(0, 120);
  if (query.length < 3) return [];
  const code = isCountryCode(country) ? country.toUpperCase() : "";
  const key = `${code}|${query.toLowerCase()}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL_MS) return hit.value;

  // The country name in the text biases Photon towards that country.
  const text = code ? `${query} ${countryName(code)}` : query;
  const url = new URL(PHOTON);
  url.searchParams.set("q", text);
  url.searchParams.set("limit", "12");
  url.searchParams.set("lang", "en");
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error(`Photon ${response.status}`);
  const body = (await response.json()) as { features?: { properties?: PhotonProps }[] };
  const typed = typedNumber(query);
  const seen = new Set<string>();
  const all: AddressSuggestion[] = [];
  for (const feature of body.features ?? []) {
    const item = toSuggestion(feature, typed);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    all.push(item);
  }
  // Selected country first, then results whose city or state was typed, then a house number over a bare street.
  const words = fold(query)
    .split(/[\s,]+/)
    .filter((word) => word.length >= 3 && !/\d/.test(word));
  const placeScore = (s: AddressSuggestion) => {
    const area = fold(`${s.city} ${s.state}`).split(/[\s,]+/);
    const street = fold(s.line).split(/[\s,]+/);
    // Words that are part of the street name say nothing about the city.
    return words.filter((word) => !street.includes(word) && area.some((part) => part.startsWith(word))).length;
  };
  const rank = (s: AddressSuggestion) => (code && s.countryCode === code ? 0 : 2) + (s.complete ? 0 : 1);
  const value = all
    .map((s, i) => ({ s, i, score: placeScore(s) }))
    .sort((a, b) => Math.floor(rank(a.s) / 2) - Math.floor(rank(b.s) / 2) || b.score - a.score || rank(a.s) - rank(b.s) || a.i - b.i)
    .map(({ s }) => s)
    .slice(0, 6);

  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: now, value });
  return value;
}
