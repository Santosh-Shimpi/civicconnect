import { describe, expect, it } from 'vitest';
import {
  distanceKm,
  findPotentialDuplicates,
  isWithinKarnatakaBounds,
  maskPublicCoordinates,
} from '@/lib/geo-privacy';
import { seedComplaints } from '@/lib/data';

describe('geo-privacy and duplicate detection', () => {
  it('masks exact coordinates deterministically and never returns raw doorstep values', () => {
    const exactLat = 16.205512;
    const exactLng = 77.355089;
    const m1 = maskPublicCoordinates(exactLat, exactLng, 'CC-2026-00001');
    const m2 = maskPublicCoordinates(exactLat, exactLng, 'CC-2026-00001');

    expect(m1).toEqual(m2);
    expect(m1.publicLatitude).not.toBe(exactLat);
    expect(m1.publicLongitude).not.toBe(exactLng);
    expect(distanceKm(exactLat, exactLng, m1.publicLatitude, m1.publicLongitude)).toBeLessThan(2);
  });

  it('checks Karnataka bounding box accurately', () => {
    expect(isWithinKarnatakaBounds(16.2076, 77.3463)).toBe(true); // Raichur
    expect(isWithinKarnatakaBounds(12.9716, 77.5946)).toBe(true); // Bengaluru
    expect(isWithinKarnatakaBounds(19.076, 72.8777)).toBe(false); // Mumbai
  });

  it('detects potential duplicate open complaints nearby', () => {
    const matches = findPotentialDuplicates(
      {
        title: 'Pothole near Gandhi Chowk road',
        category: 'Pothole / Road Damage',
        district: 'Raichur',
        taluk: 'Raichur',
        area: 'Gandhi Chowk',
        latitude: 16.2056,
        longitude: 77.3551,
      },
      seedComplaints
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].id).toBe('CC-2026-00001');
  });

  it('does not flag resolved complaints as duplicates', () => {
    const matches = findPotentialDuplicates(
      {
        title: 'Streetlight not working',
        category: 'Streetlight Failure',
        district: 'Raichur',
        taluk: 'Raichur',
        area: 'Station Road',
        latitude: 16.198,
        longitude: 77.361,
      },
      seedComplaints
    );
    expect(matches.length).toBe(0);
  });
});
