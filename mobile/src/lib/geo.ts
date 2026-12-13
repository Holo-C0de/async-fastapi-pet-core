interface NominatimAddress {
  road?: string;
  pedestrian?: string;
  residential?: string;
  neighbourhood?: string;
  suburb?: string;
  hamlet?: string;
  city?: string;
  town?: string;
  village?: string;
  house_number?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
}

export async function reverseGeocodeStreet(latitude: number, longitude: number): Promise<string | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&accept-language=ru`,
      { headers: { Accept: 'application/json' } },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as NominatimResponse;
    const address = data.address ?? {};
    const road =
      address.road ??
      address.pedestrian ??
      address.residential ??
      address.neighbourhood ??
      address.suburb ??
      address.hamlet ??
      address.city ??
      address.town ??
      address.village ??
      null;
    if (!road) return null;
    return address.house_number ? `${road}, ${address.house_number}` : road;
  } catch {
    return null;
  }
}

export function yandexMapsUrl(latitude: number | null, longitude: number | null, street: string | null): string {
  if (latitude !== null && longitude !== null) {
    return `https://yandex.ru/maps/?pt=${longitude},${latitude}&z=17&l=map`;
  }
  return `https://yandex.ru/maps/?text=${encodeURIComponent(street ?? '')}`;
}
