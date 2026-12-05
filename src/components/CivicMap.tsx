

import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useState } from 'react';
import {
  GeoJSON,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L, { type Layer, type PathOptions } from 'leaflet';
import type { Feature, GeoJsonObject } from 'geojson';
import type { Complaint } from '@/lib/types';
import { KARNATAKA_DISTRICTS, RAICHUR_TALUK_CENTERS } from '@/lib/karnataka-data';

const pin = (color: string, size = 16) =>
  L.divIcon({
    className: 'custom-map-pin',
    html: `<span style="background:${color};width:${size}px;height:${size}px"></span>`,
    iconSize: [size + 4, size + 4],
    iconAnchor: [(size + 4) / 2, (size + 4) / 2],
  });

function isGeoJsonFeatureCollection(value: unknown): value is GeoJsonObject {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    record.type === 'FeatureCollection' &&
    Array.isArray(record.features) &&
    record.features.length > 0
  );
}

function MapClick({
  onPick,
}: {
  onPick?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Focus({
  district,
  taluk,
}: {
  district: string;
  taluk?: string;
}) {
  const map = useMap();
  useEffect(() => {
    if (district === 'Raichur' && taluk && RAICHUR_TALUK_CENTERS[taluk]) {
      const t = RAICHUR_TALUK_CENTERS[taluk];
      map.flyTo([t.lat, t.lng], 11, { duration: 0.6 });
      return;
    }
    const found = KARNATAKA_DISTRICTS.find((d) => d.name === district);
    if (found) {
      map.flyTo(
        [found.center_lat, found.center_lng],
        district === 'Raichur' ? 9 : 8,
        { duration: 0.6 }
      );
    } else {
      map.fitBounds([
        [11.5, 73.8],
        [18.5, 78.6],
      ]);
    }
  }, [district, taluk, map]);
  return null;
}

function extractFeatureDistrictName(feature?: Feature): string | null {
  const props = (feature?.properties || {}) as Record<string, unknown>;
  const candidates = [
    props.district,
    props.DISTRICT,
    props.dtname,
    props.NAME_2,
    props.name,
  ];
  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const match = KARNATAKA_DISTRICTS.find(
      (d) =>
        d.name.toLowerCase() === raw.trim().toLowerCase() ||
        raw.toLowerCase().includes(d.name.toLowerCase())
    );
    if (match) return match.name;
  }
  return null;
}

function extractTalukName(feature?: Feature): string {
  const props = (feature?.properties || {}) as Record<string, unknown>;
  const val =
    props.taluk ||
    props.TALUK ||
    props.sdtname ||
    props.NAME_3 ||
    props.name ||
    'Taluk';
  return String(val);
}

export default function CivicMap({
  complaints,
  district,
  taluk,
  compact = false,
  showExactCoordinates = false,
  pickedLocation,
  onSelect,
  onDistrictSelect,
  onTalukSelect,
  onPick,
}: {
  complaints: Complaint[];
  district: string;
  taluk?: string;
  compact?: boolean;
  showExactCoordinates?: boolean;
  pickedLocation?: { lat: number; lng: number } | null;
  onSelect?: (c: Complaint) => void;
  onDistrictSelect?: (districtName: string) => void;
  onTalukSelect?: (talukName: string) => void;
  onPick?: (lat: number, lng: number) => void;
}) {
  const [districtGeo, setDistrictGeo] = useState<GeoJsonObject | null>(null);
  const [raichurTalukGeo, setRaichurTalukGeo] = useState<GeoJsonObject | null>(
    null
  );
  const [tilesUnavailable, setTilesUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/geo/karnataka-districts.geojson')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        if (active && isGeoJsonFeatureCollection(d)) setDistrictGeo(d);
      })
      .catch(() => {
        // Fallback: district centers and markers remain available
      });

    fetch('/geo/raichur-taluks.geojson')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        if (active && isGeoJsonFeatureCollection(d)) setRaichurTalukGeo(d);
      })
      .catch(() => {
        // Fallback: taluk centers remain available
      });

    return () => {
      active = false;
    };
  }, []);

  const countsByDistrict = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of complaints) {
      map.set(c.district, (map.get(c.district) || 0) + 1);
    }
    return map;
  }, [complaints]);

  const districtStyle = (feature?: Feature): PathOptions => {
    const dName = extractFeatureDistrictName(feature);
    const isSelected = dName === district;
    const isRaichur = dName === 'Raichur';
    return {
      color: isSelected ? '#087e78' : isRaichur ? '#0d9488' : '#7b93a6',
      weight: isSelected ? 3 : isRaichur ? 2 : 1,
      fillColor: isSelected ? '#14b8a6' : isRaichur ? '#2dd4bf' : '#cbd5e1',
      fillOpacity: isSelected ? 0.22 : isRaichur ? 0.12 : 0.05,
    };
  };

  const talukStyle = (feature?: Feature): PathOptions => {
    const tName = extractTalukName(feature);
    const isSelected = taluk && tName.toLowerCase() === taluk.toLowerCase();
    return {
      color: isSelected ? '#0f172a' : '#0f766e',
      weight: isSelected ? 2.5 : 1.5,
      dashArray: isSelected ? undefined : '4 3',
      fillColor: isSelected ? '#087e78' : '#5eead4',
      fillOpacity: isSelected ? 0.24 : 0.09,
    };
  };

  const onEachDistrict = (feature: Feature, layer: Layer) => {
    const name = extractFeatureDistrictName(feature);
    if (!name) return;
    const count = countsByDistrict.get(name) || 0;
    layer.bindTooltip(`${name} district · ${count} issues`, { sticky: true });
    if (onDistrictSelect) {
      layer.on({
        click: () => onDistrictSelect(name),
      });
    }
  };

  const onEachTaluk = (feature: Feature, layer: Layer) => {
    const tName = extractTalukName(feature);
    const count = complaints.filter(
      (c) =>
        c.district === 'Raichur' &&
        c.taluk.toLowerCase() === tName.toLowerCase()
    ).length;
    layer.bindTooltip(`${tName} taluk · ${count} issues`, { sticky: true });
    if (onTalukSelect) {
      layer.on({
        click: () => onTalukSelect(tName),
      });
    }
  };

  return (
    <div className="relative h-full w-full">
      {tilesUnavailable && (
        <div className="pointer-events-none absolute left-3 top-3 z-[400] rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-xs">
          Basemap tiles offline — showing bundled GeoJSON boundaries & pins
        </div>
      )}
      <MapContainer
        center={compact ? [16.2076, 77.3463] : [15.2, 76.2]}
        zoom={compact ? 10 : 7}
        scrollWheelZoom={!compact}
        zoomControl={!compact}
        className="leaflet-map h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            tileerror: () => setTilesUnavailable(true),
            tileload: () => setTilesUnavailable(false),
          }}
        />
        <Focus district={compact ? 'Raichur' : district} taluk={taluk} />
        <MapClick onPick={onPick} />

        {districtGeo && (
          <GeoJSON
            key={`dist-${district}-${complaints.length}`}
            data={districtGeo}
            style={districtStyle}
            onEachFeature={onEachDistrict}
          />
        )}

        {raichurTalukGeo && (district === 'Raichur' || compact) && (
          <GeoJSON
            key={`taluk-${taluk || 'all'}-${complaints.length}`}
            data={raichurTalukGeo}
            style={talukStyle}
            onEachFeature={onEachTaluk}
          />
        )}

        {!compact &&
          KARNATAKA_DISTRICTS.map((d) => {
            const count = countsByDistrict.get(d.name) || 0;
            return (
              <Marker
                key={d.code}
                position={[d.center_lat, d.center_lng]}
                icon={pin(
                  d.name === district
                    ? '#087e78'
                    : d.name === 'Raichur'
                      ? '#0d9488'
                      : '#64748b',
                  d.name === district ? 16 : 12
                )}
                eventHandlers={{
                  click: () => onDistrictSelect?.(d.name),
                }}
              >
                <Popup>
                  <b>{d.name} district</b>
                  <br />
                  {count} matching reports
                </Popup>
              </Marker>
            );
          })}

        {pickedLocation && (
          <Marker
            position={[pickedLocation.lat, pickedLocation.lng]}
            icon={pin('#2563eb', 18)}
          >
            <Popup>
              <b>Selected Issue Pin</b>
              <br />
              {pickedLocation.lat.toFixed(4)}, {pickedLocation.lng.toFixed(4)}
            </Popup>
          </Marker>
        )}

        {complaints.map((c) => {
          const lat = showExactCoordinates ? c.latitude : c.public_latitude;
          const lng = showExactCoordinates ? c.longitude : c.public_longitude;
          return (
            <Marker
              key={c.id}
              position={[lat, lng]}
              icon={pin(c.status === 'Resolved' ? '#16a34a' : '#ef4444', 15)}
              eventHandlers={{ click: () => onSelect?.(c) }}
            >
              <Popup>
                <div className="space-y-1 text-xs">
                  <b className="block">{c.complaint_number || c.id}</b>
                  <span>{c.category}</span>
                  <br />
                  <span>
                    {c.taluk}, {c.district} · <b>{c.status}</b>
                  </span>
                  {onSelect && (
                    <div>
                      <button
                        type="button"
                        className="map-popup-button"
                        onClick={() => onSelect(c)}
                      >
                        View details
                      </button>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}