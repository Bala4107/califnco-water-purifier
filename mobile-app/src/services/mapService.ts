export interface OsmSearchResult {
  placeId: string;
  displayName: string;
  latitude: number;
  longitude: number;
  city: string;
  state: string;
  pincode: string;
  line1: string;
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    house_number?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    state?: string;
    postcode?: string;
  };
}

function parseNominatimAddress(item: NominatimItem): OsmSearchResult {
  const addr = item.address || {};
  const lineParts = [addr.house_number, addr.road, addr.neighbourhood || addr.suburb].filter(Boolean);
  const city = addr.city || addr.town || addr.village || addr.state_district || '';
  return {
    placeId: String(item.place_id || `${item.lat}_${item.lon}`),
    displayName: item.display_name || '',
    latitude: Number(item.lat),
    longitude: Number(item.lon),
    city,
    state: addr.state || '',
    pincode: addr.postcode || '',
    line1: lineParts.join(', ') || item.display_name.split(',').slice(0, 2).join(',').trim(),
  };
}

export async function searchOsmLocations(queryText: string): Promise<OsmSearchResult[]> {
  const trimmed = queryText.trim();
  if (!trimmed) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(
    trimmed
  )}`;
  const resp = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'en',
      'User-Agent': 'CalifncoWaterPurifierApp/1.0',
    },
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as NominatimItem[];
  return data.map(parseNominatimAddress);
}

export async function reverseGeocodeOsm(lat: number, lon: number): Promise<OsmSearchResult | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lon}`;
    const resp = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
        'User-Agent': 'CalifncoWaterPurifierApp/1.0',
      },
    });
    if (!resp.ok) return null;
    const item = (await resp.json()) as NominatimItem;
    return parseNominatimAddress(item);
  } catch {
    return null;
  }
}
