export interface ReverseGeocodeResult {
  displayName: string;
  country: string;
  state: string;
  city: string;
  postalCode: string;
}

export interface DetectedLocationResult extends ReverseGeocodeResult {
  latitude: number;
  longitude: number;
  altitude: number | null;
}

const readPostalCode = (source: Record<string, unknown> = {}): string =>
  String(source.postcode || source.postalCode || source.zip || source.zipcode || '');

export const getCurrentBrowserPosition = async (): Promise<GeolocationPosition> => {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported in this browser.');
  }

  const attempt = (options: PositionOptions) =>
    new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });

  try {
    return await attempt({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });
  } catch (error) {
    const geoError = error as GeolocationPositionError;
    if (geoError?.code === 2 || geoError?.code === 3) {
      return attempt({
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: 120000,
      });
    }
    throw error;
  }
};

export const reverseGeocodeCoordinates = async (
  latitude: number,
  longitude: number
): Promise<ReverseGeocodeResult> => {
  const providers: Array<{
    url: string;
    map: (payload: Record<string, any>) => ReverseGeocodeResult;
  }> = [
    {
      url: `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      map: (payload) => ({
        displayName: String(payload?.display_name || ''),
        country: String(payload?.address?.country || ''),
        state: String(payload?.address?.state || payload?.address?.region || ''),
        city: String(
          payload?.address?.city ||
            payload?.address?.town ||
            payload?.address?.village ||
            payload?.address?.county ||
            ''
        ),
        postalCode: readPostalCode(payload?.address || {}),
      }),
    },
    {
      url: `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      map: (payload) => ({
        displayName: Array.isArray(payload?.localityInfo?.informative)
          ? payload.localityInfo.informative
              .map((entry: Record<string, unknown>) => entry?.name)
              .filter(Boolean)
              .join(', ')
          : '',
        country: String(payload?.countryName || ''),
        state: String(payload?.principalSubdivision || ''),
        city: String(payload?.city || payload?.locality || ''),
        postalCode: readPostalCode(payload),
      }),
    },
  ];

  for (const provider of providers) {
    try {
      const response = await fetch(provider.url, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) continue;

      const payload = (await response.json()) as Record<string, any>;
      const mapped = provider.map(payload);
      if (mapped.displayName || mapped.country || mapped.city) {
        return mapped;
      }
    } catch {
      // Fall back to next reverse-geocoding provider
    }
  }

  throw new Error('Failed to fetch address from location.');
};

export const fetchElevationMeters = async (
  latitude: number,
  longitude: number
): Promise<number | null> => {
  try {
    const response = await fetch(
      `https://api.opentopodata.org/v1/srtm90m?locations=${latitude},${longitude}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) return null;

    const payload = (await response.json()) as { results?: Array<{ elevation?: number }> };
    const meters = payload?.results?.[0]?.elevation;
    return Number.isFinite(meters) ? Number(meters) : null;
  } catch {
    return null;
  }
};

export const detectCurrentLocationDetails = async (): Promise<DetectedLocationResult> => {
  const position = await getCurrentBrowserPosition();
  const { latitude, longitude } = position.coords;
  let altitude = position.coords.altitude;

  if (!Number.isFinite(altitude)) {
    altitude = await fetchElevationMeters(latitude, longitude);
  }

  const geocoded = await reverseGeocodeCoordinates(latitude, longitude).catch(() => ({
    displayName: `${latitude}, ${longitude}${Number.isFinite(altitude) ? `, ${altitude}` : ''}`,
    country: '',
    state: '',
    city: '',
    postalCode: '',
  }));

  return {
    latitude,
    longitude,
    altitude: Number.isFinite(altitude) ? Number(altitude) : null,
    ...geocoded,
  };
};

export const formatGeolocationErrorMessage = (error: unknown): string => {
  const geoError = error as GeolocationPositionError & Error;
  if (geoError?.code === 1) {
    return 'Location permission denied. Please allow location access and try again.';
  }
  if (geoError?.code === 2) {
    return 'Location unavailable. Please check GPS/network and try again.';
  }
  if (geoError?.code === 3) {
    return 'Location request timed out. Please try again.';
  }
  return geoError?.message || 'Unable to detect your current location.';
};

