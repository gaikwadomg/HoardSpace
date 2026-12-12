'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Search } from 'lucide-react';
import type { HoardingItem } from '@/types/marketplace';
import { formatINR } from '@/lib/utils';

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export function InteractiveMap({
  hoardings,
  selectedId,
  onSelectHoarding,
  onSearchBounds,
  center = [76.5, 20.5],
  zoom = 4.4,
  heightClass = 'h-[500px]',
}: {
  hoardings: HoardingItem[];
  selectedId?: string | null;
  onSelectHoarding?: (id: string) => void;
  onSearchBounds?: (bounds: MapBounds) => void;
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>>(
    new Map()
  );
  const [mapMoved, setMapMoved] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    const styleUrl: string | maplibregl.StyleSpecification = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/light-v11?access_token=${mapboxToken}`
      : {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tiles: ['https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '&copy; OpenStreetMap &copy; CARTO',
            },
          },
          layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
        };

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center,
      zoom,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.on('moveend', () => setMapMoved(true));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers whenever hoardings list changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current.clear();

    const bounds = new maplibregl.LngLatBounds();

    hoardings.forEach((h) => {
      const el = document.createElement('button');
      el.type = 'button';
      const isAvailable = h.isAvailableForSelectedDates ?? h.availabilityStatus === 'AVAILABLE';
      el.className = `px-2.5 py-1 rounded-full text-xs font-bold shadow-md border transition-transform cursor-pointer ${
        h.id === selectedId
          ? 'bg-navy-900 text-white border-white scale-110 z-20'
          : isAvailable
          ? 'bg-blue-600 text-white border-white hover:scale-105'
          : 'bg-slate-700 text-white border-white hover:scale-105'
      }`;
      el.textContent = formatINR(h.monthlyPrice);

      const popupHtml = `
        <div style="width:230px;font-family:Inter,sans-serif;">
          <img src="${h.images?.[0]?.url || '/images/hoardings/hero-billboard.jpg'}" style="width:100%;height:110px;object-fit:cover;" />
          <div style="padding:10px;">
            <div style="font-size:12px;font-weight:700;color:#0F172A;line-height:1.3;">${h.title}</div>
            <div style="font-size:11px;color:#64748B;margin-top:4px;">${h.locality}, ${h.city} · ${h.widthFt}×${h.heightFt}ft</div>
            <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:13px;color:#2563EB;">${formatINR(h.monthlyPrice)}/mo</strong>
              <a href="/hoardings/${h.id}" style="font-size:11px;font-weight:600;color:#0F172A;text-decoration:underline;">View</a>
            </div>
          </div>
        </div>
      `;

      const popup = new maplibregl.Popup({ offset: 18 }).setHTML(popupHtml);

      el.addEventListener('click', () => {
        onSelectHoarding?.(h.id);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([h.longitude, h.latitude])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.set(h.id, { marker, el });
      bounds.extend([h.longitude, h.latitude]);
    });

    if (hoardings.length > 0 && !mapMoved) {
      if (hoardings.length === 1) {
        map.flyTo({ center: [hoardings[0].longitude, hoardings[0].latitude], zoom: 13 });
      } else {
        map.fitBounds(bounds, { padding: 55, maxZoom: 12, duration: 500 });
      }
    }
  }, [hoardings]);

  // Highlight selected marker and fly smoothly
  useEffect(() => {
    markersRef.current.forEach(({ el }, id) => {
      if (id === selectedId) {
        el.classList.add('ring-4', 'ring-blue-300', 'scale-110', 'z-20');
      } else {
        el.classList.remove('ring-4', 'ring-blue-300', 'scale-110', 'z-20');
      }
    });
  }, [selectedId]);

  const handleSearchArea = () => {
    const map = mapRef.current;
    if (!map || !onSearchBounds) return;
    const b = map.getBounds();
    onSearchBounds({
      north: b.getNorth(),
      south: b.getSouth(),
      east: b.getEast(),
      west: b.getWest(),
    });
    setMapMoved(false);
  };

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full" />
      {onSearchBounds && mapMoved && (
        <button
          type="button"
          onClick={handleSearchArea}
          className="absolute left-1/2 top-4 z-10 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-elevated transition hover:bg-slate-50"
        >
          <Search className="h-3.5 w-3.5 text-blue-600" />
          Search this map area
        </button>
      )}
    </div>
  );
}
