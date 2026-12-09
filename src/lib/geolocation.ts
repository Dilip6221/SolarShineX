export interface DetectedLocation {
  address: string;
  latitude: number;
  longitude: number;
  city?: string;
  pincode?: string;
  mapsUrl: string;
}

/**
 * Requests device GPS coordinates and reverse geocodes them into a readable Indian address.
 */
export async function getCurrentLocationAddress(): Promise<DetectedLocation> {
  if (typeof window === "undefined" || !navigator.geolocation) {
    throw new Error(
      "Geolocation is not supported by your browser. Please enter your installation address manually."
    );
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  }).catch((err: GeolocationPositionError) => {
    if (err.code === 1) {
      throw new Error(
        "Location permission was denied. Please allow location access in your browser or type your address manually."
      );
    } else if (err.code === 2) {
      throw new Error(
        "Location information is currently unavailable on your device. Please type your address manually."
      );
    } else if (err.code === 3) {
      throw new Error(
        "Location request timed out. Please try again or type your address manually."
      );
    }
    throw new Error("Unable to retrieve location. Please type your address manually.");
  });

  const { latitude, longitude } = position.coords;

  const res = await fetch(`/api/geocode/reverse?lat=${latitude}&lng=${longitude}`);
  const data = await res.json();

  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to resolve your address from GPS.");
  }

  return {
    address: data.address,
    latitude,
    longitude,
    city: data.city,
    pincode: data.pincode,
    mapsUrl: data.mapsUrl || `https://www.google.com/maps?q=${latitude},${longitude}`,
  };
}

/**
 * Builds a universal Google Maps Directions URL starting from the viewer's current location
 * directly to the customer's exact GPS coordinates (if available) or street address.
 */
export function getGoogleMapsDirectionsUrl(
  address: string,
  latitude?: number | null,
  longitude?: number | null
): string {
  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const destination = hasCoords ? `${latitude},${longitude}` : (address || "").trim();

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    destination
  )}&travelmode=driving`;
}
