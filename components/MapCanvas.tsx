'use client';

import { useEffect, useRef } from 'react';
import { LONDON_HOME_VIEW, MAP_BOUNDS, MAP_MAX_ZOOM, activeMapStyle } from '../lib/map-search.mjs';

export type MapPin = { id: string; lat: number; lng: number; listOfficeName: string };
export type MapBounds = { west: number; south: number; east: number; north: number };
export type MapView = { lng: number; lat: number; zoom: number };

export function MapCanvas({
  pins,
  onBounds,
  onSelect,
  onViewport,
  onUserMove,
  fitToken = 0,
  initialView = null,
  fitPinsOnLoad = false,
  visible = true,
}: {
  pins: MapPin[];
  onBounds: (bounds: MapBounds) => void;
  onSelect: (id: string) => void;
  onViewport?: (view: MapView) => void;
  onUserMove?: () => void;
  fitToken?: number;
  initialView?: MapView | null;
  fitPinsOnLoad?: boolean;
  visible?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const pinsRef = useRef(pins);
  const onBoundsRef = useRef(onBounds);
  const onSelectRef = useRef(onSelect);
  const onViewportRef = useRef(onViewport);
  const onUserMoveRef = useRef(onUserMove);
  const initialViewRef = useRef(initialView);
  const fitPinsOnLoadRef = useRef(fitPinsOnLoad);
  const readyRef = useRef(false);
  pinsRef.current = pins;
  onBoundsRef.current = onBounds;
  onSelectRef.current = onSelect;
  onViewportRef.current = onViewport;
  onUserMoveRef.current = onUserMove;

  useEffect(() => {
    let map: any = null;
    let cancelled = false;
    (async () => {
      const maplibregl = await import('maplibre-gl');
      const { Protocol } = await import('pmtiles');
      if (cancelled || !ref.current) return;
      maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
      installPmtiles(maplibregl, Protocol);
      const saved = initialViewRef.current;
      const first = pinsRef.current[0];
      const start = saved || (fitPinsOnLoadRef.current && first ? { lng: first.lng, lat: first.lat, zoom: 10 } : LONDON_HOME_VIEW);
      map = new maplibregl.Map({
        container: ref.current,
        style: activeMapStyle({ MAP_ORIGIN: window.location.origin }) as any,
        center: [start.lng, start.lat],
        zoom: start.zoom,
        maxZoom: MAP_MAX_ZOOM,
        maxBounds: [[MAP_BOUNDS.west, MAP_BOUNDS.south], [MAP_BOUNDS.east, MAP_BOUNDS.north]],
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('load', () => {
        if (cancelled || !map) return;
        map.addSource('listings', {
          type: 'geojson',
          data: featureCollection(pinsRef.current),
          cluster: true,
          clusterRadius: 48,
          clusterMaxZoom: 14,
        });
        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'listings',
          filter: ['has', 'point_count'],
          paint: { 'circle-color': '#10173f', 'circle-radius': 16, 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' },
        });
        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'listings',
          filter: ['has', 'point_count'],
          layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12 },
          paint: { 'text-color': '#ffffff' },
        });
        map.addLayer({
          id: 'pins',
          type: 'circle',
          source: 'listings',
          filter: ['!', ['has', 'point_count']],
          paint: { 'circle-color': '#10173f', 'circle-radius': 7, 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' },
        });
        map.on('click', 'pins', (event: any) => {
          const id = event.features && event.features[0] && event.features[0].properties && event.features[0].properties.id;
          if (id) onSelectRef.current(String(id));
        });
        map.on('click', 'clusters', (event: any) => {
          const feature = event.features && event.features[0];
          const source = map && map.getSource('listings');
          const clusterId = feature && feature.properties && feature.properties.cluster_id;
          if (!feature || clusterId == null || !source || !source.getClusterExpansionZoom) return;
          source.getClusterExpansionZoom(clusterId, (error: unknown, zoom: number) => {
            if (error || !feature.geometry || !feature.geometry.coordinates) return;
            map && map.easeTo({ center: feature.geometry.coordinates, zoom });
          });
        });
        map.on('moveend', () => {
          if (!map) return;
          reportMap(map, onBoundsRef.current, onViewportRef.current);
          if (readyRef.current) onUserMoveRef.current?.();
        });
        if (!saved && fitPinsOnLoadRef.current) fitPins(map, pinsRef.current);
        else if (saved) map.jumpTo({ center: [saved.lng, saved.lat], zoom: saved.zoom });
        mapRef.current = map;
        reportMap(map, onBoundsRef.current, onViewportRef.current);
        readyRef.current = true;
      });
    })();
    return () => {
      cancelled = true;
      readyRef.current = false;
      if (map) map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const source = mapRef.current && mapRef.current.getSource('listings');
    if (source) source.setData(featureCollection(pins));
  }, [pins]);

  useEffect(() => {
    if (!fitToken || !mapRef.current) return;
    fitPins(mapRef.current, pinsRef.current);
  }, [fitToken]);

  useEffect(() => {
    if (!visible || !mapRef.current) return;
    mapRef.current.resize();
  }, [visible]);

  return <div ref={ref} className="search-map-canvas" data-map-canvas="true" />;
}

function reportMap(map: any, onBounds: (bounds: MapBounds) => void, onViewport?: (view: MapView) => void) {
  const bounds = map.getBounds();
  const center = map.getCenter();
  onBounds({ west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() });
  onViewport?.({ lng: center.lng, lat: center.lat, zoom: map.getZoom() });
}

function installPmtiles(maplibregl: any, Protocol: any) {
  const root = globalThis as any;
  if (root.__primePmtilesInstalled) return;
  const protocol = new Protocol({ metadata: true });
  maplibregl.addProtocol('pmtiles', protocol.tile);
  root.__primePmtilesInstalled = true;
}

function fitPins(map: any, pins: MapPin[]) {
  if (!pins.length) return;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const pin of pins) {
    west = Math.min(west, pin.lng);
    south = Math.min(south, pin.lat);
    east = Math.max(east, pin.lng);
    north = Math.max(north, pin.lat);
  }
  if (west === east) {
    west -= 0.02;
    east += 0.02;
  }
  if (south === north) {
    south -= 0.02;
    north += 0.02;
  }
  map.fitBounds([[west, south], [east, north]], { padding: 40, maxZoom: 13, animate: false });
}

function featureCollection(pins: MapPin[]) {
  return {
    type: 'FeatureCollection',
    features: pins.map(pin => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [pin.lng, pin.lat] },
      properties: { id: pin.id, listOfficeName: pin.listOfficeName },
    })),
  };
}
