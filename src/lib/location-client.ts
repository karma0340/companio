export interface DetectedLocationResult {
  success: boolean;
  source?: 'gps' | 'ip' | 'nearest';
  city: string;
  cityName: string;
  state: string;
  area: string;
}

export async function detectCurrentLocation(options?: {
  promptGps?: boolean;
  allowBrowserGpsIfGranted?: boolean;
}): Promise<DetectedLocationResult | null> {
  const fetchIpLocation = async (): Promise<DetectedLocationResult | null> => {
    try {
      const res = await fetch('/api/location/detect', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.success && (data.cityName || data.city)) {
        return {
          success: true,
          source: data.source || 'ip',
          city: data.city || '',
          cityName: data.cityName || data.city || '',
          state: data.state || '',
          area: data.area || '',
        };
      }
    } catch {
      // ignore network error
    }
    return null;
  };

  if (typeof window === 'undefined') return null;

  let shouldTryGps = Boolean(options?.promptGps);
  if (!shouldTryGps && options?.allowBrowserGpsIfGranted && navigator.permissions?.query) {
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      if (status.state === 'granted') {
        shouldTryGps = true;
      }
    } catch {
      // permissions API unsupported
    }
  }

  if (shouldTryGps && navigator.geolocation) {
    const gpsResult = await new Promise<DetectedLocationResult | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const res = await fetch(
              `/api/location/detect?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`,
              { cache: 'no-store' }
            );
            const data = await res.json();
            if (res.ok && data?.success && (data.cityName || data.city)) {
              resolve({
                success: true,
                source: data.source || 'gps',
                city: data.city || '',
                cityName: data.cityName || data.city || '',
                state: data.state || '',
                area: data.area || '',
              });
              return;
            }
          } catch {
            // fallback to IP below
          }
          resolve(null);
        },
        () => resolve(null),
        { timeout: 6000, maximumAge: 60000 }
      );
    });
    if (gpsResult) return gpsResult;
  }

  return fetchIpLocation();
}
