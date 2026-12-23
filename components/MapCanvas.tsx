'use client';

import { useEffect, useRef } from 'react';
import { LONDON_HOME_VIEW, MAP_BOUNDS, MAP_MAX_ZOOM, activeMapStyle, rasterFallbackStyle } from '../lib/map-search.mjs';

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
    let observer: ResizeObserver | null = null;
    const resize = () => {
      if (mapRef.current) mapRef.current.resize();
    };
    (async () => {
      const maplibregl = await import('maplibre-gl');
      const { Protocol } = await import('pmtiles');
      if (cancelled || !ref.current) return;
      maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
      installPmtiles(maplibregl, Protocol);
      const saved = initialViewRef.current;
      const first = pinsRef.current[0];
      const start = saved || (fitPinsOnLoadRef.current && first ? { lng: first.lng, lat: first.lat, zoom: 10 } : LONDON_HOME_VIEW);
      const style = await resolveMapStyle();
      if (cancelled || !ref.current) return;
      map = new maplibregl.Map({
        container: ref.current,
        style: style as any,
        center: [start.lng, start.lat],
        zoom: start.zoom,
        maxZoom: MAP_MAX_ZOOM,
        maxBounds: [[MAP_BOUNDS.west, MAP_BOUNDS.south], [MAP_BOUNDS.east, MAP_BOUNDS.north]],
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      let usedFallback = Boolean((style as { name?: string }).name === 'PRIME fallback map');
      let listingsMounted = false;
      const mountListings = () => {
        if (cancelled || !map) return;
        if (listingsMounted && map.getSource('listings')) {
          map.getSource('listings').setData(featureCollection(pinsRef.current));
          map.resize();
          return;
        }
        listingsMounted = true;
        addListingLayers(map, pinsRef.current, onSelectRef.current);
        if (!saved && fitPinsOnLoadRef.current) fitPins(map, pinsRef.current);
        else if (saved) map.jumpTo({ center: [saved.lng, saved.lat], zoom: saved.zoom });
        map.resize();
        mapRef.current = map;
        if (ref.current) {
          (ref.current as any).__primeMap = map;
          ref.current.setAttribute('data-map-ready', 'true');
          ref.current.setAttribute('data-map-style', usedFallback ? 'fallback' : 'pmtiles');
        }
        reportMap(map, onBoundsRef.current, onViewportRef.current);
        readyRef.current = true;
      };
      map.on('load', mountListings);
      map.on('error', (event: any) => {
        if (cancelled || usedFallback || !map) return;
        const message = String(event && event.error && event.error.message || event && event.message || '');
        if (map.isStyleLoaded() && map.getSource('protomaps') && !/pmtiles|failed to fetch|404|tile/i.test(message)) return;
        usedFallback = true;
        listingsMounted = false;
        readyRef.current = false;
        map.setStyle(rasterFallbackStyle() as any);
        map.once('styledata', () => {
          if (!cancelled && map && map.isStyleLoaded()) mountListings();
        });
      });
      map.on('moveend', () => {
        if (!map || !readyRef.current) return;
        reportMap(map, onBoundsRef.current, onViewportRef.current);
        onUserMoveRef.current?.();
      });
      if (typeof ResizeObserver !== 'undefined' && ref.current) {
        observer = new ResizeObserver(() => resize());
        observer.observe(ref.current);
      }
      window.addEventListener('resize', resize);
    })();
    return () => {
      cancelled = true;
      readyRef.current = false;
      window.removeEventListener('resize', resize);
      if (observer) observer.disconnect();
      if (ref.current) {
        ref.current.removeAttribute('data-map-ready');
        delete (ref.current as any).__primeMap;
      }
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

async function resolveMapStyle() {
  const primary = activeMapStyle({ MAP_ORIGIN: window.location.origin });
  try {
    const response = await fetch('/api/map/tiles/', { headers: { Range: 'bytes=0-6' } });
    if (response.ok || response.status === 206) return primary;
  } catch {
    /* token-free raster tiles keep the map visible */
  }
  return rasterFallbackStyle();
}

function addListingLayers(map: any, pins: MapPin[], onSelect: (id: string) => void) {
  if (map.getSource('listings')) {
    map.getSource('listings').setData(featureCollection(pins));
    return;
  }
  map.addSource('listings', {
    type: 'geojson',
    data: featureCollection(pins),
    cluster: true,
    clusterRadius: 48,
    clusterMaxZoom: 14,
  });
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'listings',
    filter: ['has', 'point_count'],
    paint: { 'circle-color': '#10173f', 'circle-radius': 18, 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' },
  });
  map.addLayer({
    id: 'cluster-count',
    type: 'symbol',
    source: 'listings',
    filter: ['has', 'point_count'],
    layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Regular'], 'text-size': 12 },
    paint: { 'text-color': '#ffffff' },
  });
  map.addLayer({
    id: 'pin-hit',
    type: 'circle',
    source: 'listings',
    filter: ['!', ['has', 'point_count']],
    paint: { 'circle-radius': 18, 'circle-opacity': 0 },
  });
  map.addLayer({
    id: 'pins',
    type: 'circle',
    source: 'listings',
    filter: ['!', ['has', 'point_count']],
    paint: { 'circle-color': '#10173f', 'circle-radius': 8, 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' },
  });
  const openPin = (event: any) => {
    const id = event.features && event.features[0] && event.features[0].properties && event.features[0].properties.id;
    if (id) onSelect(String(id));
  };
  map.on('click', 'pins', openPin);
  map.on('click', 'pin-hit', openPin);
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
