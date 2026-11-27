import type { Location } from "./types";

/**
 * Google Maps helpers that need no API key: everything is a plain link
 * that opens in the Google Maps app / website.
 */

export function hasCoords(loc?: Location): loc is Location & { lat: number; lng: number } {
  return !!loc && typeof loc.lat === "number" && typeof loc.lng === "number";
}

/** Link that opens the pin in Google Maps. */
export function mapsLink(loc?: Location, fallbackAddress?: string): string | undefined {
  if (hasCoords(loc)) return `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
  if (loc?.url) return loc.url;
  if (fallbackAddress) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackAddress)}`;
  return undefined;
}

/** Link that starts turn-by-turn navigation to the pin. */
export function directionsLink(loc?: Location, fallbackAddress?: string): string | undefined {
  if (hasCoords(loc)) return `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`;
  if (fallbackAddress) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fallbackAddress)}`;
  return loc?.url;
}

/** Keyless embeddable map preview (iframe src). */
export function embedSrc(loc?: Location, fallbackAddress?: string): string | undefined {
  if (hasCoords(loc)) return `https://maps.google.com/maps?q=${loc.lat},${loc.lng}&z=16&output=embed`;
  if (fallbackAddress) return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackAddress)}&z=15&output=embed`;
  return undefined;
}

const valid = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/**
 * Parse whatever the user pasted: a Google Maps URL (`@lat,lng`, `q=lat,lng`,
 * `!3dlat!4dlng`, `ll=`, `destination=`) or plain "lat, lng" text.
 * Short links (maps.app.goo.gl) can't be resolved offline, so they're kept as a URL.
 */
export function parseLocation(input: string): Location | null {
  const text = input.trim();
  if (!text) return null;
  let s = text;
  try {
    s = decodeURIComponent(text);
  } catch {
    /* keep raw */
  }

  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|destination|center)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (valid(lat, lng)) {
        const isUrl = /^https?:\/\//i.test(text);
        return { lat: +lat.toFixed(6), lng: +lng.toFixed(6), url: isUrl ? text : undefined };
      }
    }
  }
  if (/^https?:\/\//i.test(text)) return { url: text };
  return null;
}

export function fmtCoords(loc?: Location) {
  return hasCoords(loc) ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}` : "";
}

/** Ask the device for its current GPS position. */
export function currentPosition(): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location is not supported on this device"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      (e) => reject(new Error(e.message || "Could not get location")),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  });
}
