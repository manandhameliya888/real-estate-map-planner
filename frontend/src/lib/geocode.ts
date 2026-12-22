/**
 * Free address search via OpenStreetMap Nominatim (no API key).
 * Usage policy: max ~1 request/second, no search-as-you-type — we only search on submit.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export type GeocodeResult = {
  label: string;
  lat: number;
  lng: number;
  /** [south, north, west, east] */
  bbox?: [number, number, number, number];
};

export async function geocode(query: string): Promise<GeocodeResult[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '6');
  url.searchParams.set('q', query);
  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Address search is unavailable right now');
  const rows = (await res.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
    boundingbox?: [string, string, string, string];
  }>;
  return rows.map((r) => ({
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
    bbox: r.boundingbox
      ? (r.boundingbox.map(Number) as [number, number, number, number])
      : undefined,
  }));
}
