export type Area = {
  id: string;
  name: string;
  slug: string;
  stateId?: string;
  type?: string;
  count?: number;
  source: string;
  verified: string;
  lat: number | null;
  lon: number | null;
};
export type Place = {
  id: string;
  name: string;
  stateId: string;
  districtId: string | null;
  lat: number;
  lon: number;
  categories: string[];
  description: string | null;
  image: string | null;
  source: string;
  verified: string;
  history?: string | null;
  hours?: string | null;
  fees?: string | null;
  transport?: string | null;
  accessibility?: string | null;
  feeIndian?: number | null;
  feeInternational?: number | null;
  bestTime?: string | null;
  km?: number;
  reason?: string;
  url: string;
  state: string;
  district: string | null;
};
export type Stats = {
  states: number;
  uts: number;
  districts: number;
  places: number;
};
export const features = [
  "taj-mahal",
  "hawa-mahal",
  "golden-temple",
  "gateway-of-india",
];
export const interests = [
  "Couple places",
  "Romantic destinations",
  "Peaceful places",
  "Green places",
  "Tourist attractions",
  "Monuments",
  "Cafés",
  "Restaurants",
  "Historical places",
  "Heritage sites",
  "Forts",
  "Palaces",
  "Museums",
  "Religious places",
  "Beaches",
  "Mountains",
  "Hill stations",
  "Lakes",
  "Waterfalls",
  "Parks",
  "Gardens",
  "Adventure",
  "Photography",
  "Hidden gems",
  "Shopping",
  "Nightlife",
  "Family places",
  "Wildlife",
  "Free-entry destinations",
];
export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const position = (p: Place) => p.lat + "," + p.lon;
export const directions = (items: Place[]) =>
  "https://www.google.com/maps/dir/?api=1&destination=" +
  position(items.at(-1)!) +
  (items.length > 1 ? "&origin=" + position(items[0]) : "") +
  (items.length > 2
    ? "&waypoints=" + items.slice(1, -1).map(position).join("%7C")
    : "");
export type Plan = {
  title: string;
  start: string;
  days: Place[][];
  budget: number;
  traveller: string;
  notes: string;
};
export const baseUrl = process.env.SITE_URL || "http://localhost:3000";
