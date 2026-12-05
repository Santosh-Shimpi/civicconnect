import type { Complaint } from './types';

/**
 * Masks exact residential/submission coordinates for public map display.
 * Rounds to 2 decimal places (~1.1 km grid) with a deterministic sub-grid
 * offset derived from the complaint ID so markers don't stack on one point
 * while never exposing exact doorstep coordinates publicly.
 */
export function maskPublicCoordinates(
  latitude: number,
  longitude: number,
  seedKey: string
): { publicLatitude: number; publicLongitude: number } {
  const baseLat = Math.round(latitude * 100) / 100;
  const baseLng = Math.round(longitude * 100) / 100;

  let hash = 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) | 0;
  }
  const latOffset = (((hash & 0xff) / 255) - 0.5) * 0.008;
  const lngOffset = ((((hash >> 8) & 0xff) / 255) - 0.5) * 0.008;

  return {
    publicLatitude: Number((baseLat + latOffset).toFixed(4)),
    publicLongitude: Number((baseLng + lngOffset).toFixed(4)),
  };
}

/**
 * Checks whether a coordinate pair falls within Karnataka's approximate geographic bounds.
 */
export function isWithinKarnatakaBounds(latitude: number, longitude: number): boolean {
  return latitude >= 11.4 && latitude <= 18.6 && longitude >= 73.8 && longitude <= 78.7;
}

/**
 * Haversine distance in kilometers between two lat/lng points.
 */
export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeWords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

/**
 * Finds open complaints that look like potential duplicates based on
 * same category + same district/taluk + either close proximity (<= 0.75 km)
 * or strong title/locality keyword overlap.
 */
export function findPotentialDuplicates(
  candidate: {
    title: string;
    category: string;
    district: string;
    taluk: string;
    area: string;
    latitude: number;
    longitude: number;
  },
  existing: Complaint[]
): Complaint[] {
  const titleWords = normalizeWords(candidate.title);
  const areaLower = candidate.area.trim().toLowerCase();

  return existing
    .filter((item) => {
      if (item.status === 'Rejected' || item.status === 'Resolved') return false;
      if (item.category !== candidate.category) return false;
      if (item.district !== candidate.district) return false;

      const dist = distanceKm(
        candidate.latitude,
        candidate.longitude,
        item.latitude ?? item.public_latitude,
        item.longitude ?? item.public_longitude
      );
      if (dist <= 0.75) return true;

      const itemTitleWords = normalizeWords(item.title);
      let shared = 0;
      for (const word of titleWords) {
        if (itemTitleWords.has(word)) shared += 1;
      }
      const sameArea =
        areaLower.length >= 3 && item.area.toLowerCase().includes(areaLower);
      return (sameArea && item.taluk === candidate.taluk) || shared >= 2;
    })
    .slice(0, 3);
}
