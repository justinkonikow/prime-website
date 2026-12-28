'use client';

import { useEffect, useRef } from 'react';
import { LONDON_HOME_VIEW, MAP_BOUNDS, MAP_MAX_ZOOM, VOYAGER_PROBE, osmRasterStyle, rasterFallbackStyle, selfHostedStyle, voyagerTileUsable } from '../lib/map-search.mjs';

export type MapPin = { id: string; lat: number; lng: number; listOfficeName: string; listPrice?: number | null; priceLabel?: string };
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
  selectedId = null,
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
  selectedId?: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const maplibreRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const pinsRef = useRef(pins);
  const selectedRef = useRef(selectedId);
  const onBoundsRef = useRef(onBounds);
  const onSelectRef = useRef(onSelect);
  const onViewportRef = useRef(onViewport);
  const onUserMoveRef = useRef(onUserMove);
  const initialViewRef = useRef(initialView);
  const fitPinsOnLoadRef = useRef(fitPinsOnLoad);
  const readyRef = useRef(false);
  pinsRef.current = pins;
  selectedRef.current = selectedId;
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
      maplibreRef.current = maplibregl;
      maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
      installPmtiles(maplibregl, Protocol);
      const saved = initialViewRef.current;
      const first = pinsRef.current[0];
      const start = saved || (fitPinsOnLoadRef.current && first ? { lng: first.lng, lat: first.lat, zoom: 10 } : LONDON_HOME_VIEW);
      const resolved = await resolveMapStyle();
      if (cancelled || !ref.current) return;
      let styleKind = resolved.kind;
      map = new maplibregl.Map({
        container: ref.current,
        style: resolved.style as any,
        center: [start.lng, start.lat],
        zoom: start.zoom,
        maxZoom: MAP_MAX_ZOOM,
        maxBounds: [[MAP_BOUNDS.west, MAP_BOUNDS.south], [MAP_BOUNDS.east, MAP_BOUNDS.north]],
        attributionControl: false,
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      let listingsMounted = false;
      const mountListings = () => {
        if (cancelled || !map) return;
        if (listingsMounted && map.getSource('listings')) {
          map.getSource('listings').setData(featureCollection(pinsRef.current));
          syncPriceMarkers(map, maplibregl, markersRef.current, pinsRef.current, selectedRef.current, onSelectRef.current);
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
          ref.current.setAttribute('data-map-style', styleKind);
        }
        reportMap(map, onBoundsRef.current, onViewportRef.current);
        readyRef.current = true;
        const refresh = () => {
          if (!cancelled && map) syncPriceMarkers(map, maplibregl, markersRef.current, pinsRef.current, selectedRef.current, onSelectRef.current);
        };
        map.on('idle', refresh);
        map.on('moveend', refresh);
        refresh();
      };
      map.on('load', mountListings);
      map.on('error', (event: any) => {
        if (cancelled || styleKind === 'osm' || !map) return;
        const message = String(event && event.error && event.error.message || event && event.message || '');
        if (/glyph|font|sprite/i.test(message)) return;
        if (map.isStyleLoaded() && !/failed to fetch|404|tile|ajax|pmtiles/i.test(message)) return;
        const nextKind = styleKind === 'voyager' ? 'protomaps' : 'osm';
        styleKind = nextKind;
        listingsMounted = false;
        readyRef.current = false;
        map.setStyle((nextKind === 'protomaps' ? selfHostedStyle(window.location.origin) : osmRasterStyle()) as any);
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
      clearMarkers(markersRef.current);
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
    if (mapRef.current && maplibreRef.current) {
      syncPriceMarkers(mapRef.current, maplibreRef.current, markersRef.current, pins, selectedId, onSelectRef.current);
    }
  }, [pins, selectedId]);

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
  try {
    const response = await fetch(VOYAGER_PROBE);
    const bytes = response.ok ? await response.arrayBuffer() : new ArrayBuffer(0);
    if (voyagerTileUsable(bytes.byteLength)) return { kind: 'voyager', style: rasterFallbackStyle() };
  } catch {
    /* Voyager is unavailable or watermarked. Use the self-hosted basemap. */
  }
  return { kind: 'protomaps', style: selfHostedStyle(window.location.origin) };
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
    clusterRadius: 46,
    clusterMaxZoom: 12,
  });
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'listings',
    filter: ['has', 'point_count'],
    paint: { 'circle-color': '#0B1A33', 'circle-radius': 18, 'circle-stroke-width': 3, 'circle-stroke-color': '#C5A25D' },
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
    paint: { 'circle-color': '#10173f', 'circle-radius': 4, 'circle-opacity': 0, 'circle-stroke-width': 0 },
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
  map.fitBounds([[west, south], [east, north]], { padding: 48, maxZoom: 13, animate: false });
}

function featureCollection(pins: MapPin[]) {
  return {
    type: 'FeatureCollection',
    features: pins.map(pin => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [pin.lng, pin.lat] },
      properties: { id: pin.id, listOfficeName: pin.listOfficeName, priceLabel: pin.priceLabel || '' },
    })),
  };
}

function visiblePinIds(map: any, pins: MapPin[]) {
  if (!map.getLayer || !map.getLayer('pin-hit')) return new Set(pins.map(pin => pin.id));
  const features = map.queryRenderedFeatures({ layers: ['pin-hit'] }) || [];
  if (!features.length) {
    const clustered = map.queryRenderedFeatures({ layers: ['clusters'] }) || [];
    if (clustered.length) return new Set<string>();
    return new Set(pins.map(pin => pin.id));
  }
  return new Set(features.map((feature: any) => String(feature.properties && feature.properties.id || '')).filter(Boolean));
}

function clearMarkers(markers: Map<string, any>) {
  for (const marker of markers.values()) marker.remove();
  markers.clear();
}

function syncPriceMarkers(
  map: any,
  maplibregl: any,
  markers: Map<string, any>,
  pins: MapPin[],
  selectedId: string | null,
  onSelect: (id: string) => void,
) {
  if (!map || !maplibregl) return;
  const visible = visiblePinIds(map, pins);
  const keep = new Set<string>();
  for (const pin of pins) {
    if (!visible.has(pin.id)) continue;
    keep.add(pin.id);
    const existing = markers.get(pin.id);
    if (existing) {
      existing.setLngLat([pin.lng, pin.lat]);
      const node = existing.getElement();
      if (node) {
        node.textContent = pin.priceLabel || 'Price';
        node.classList.toggle('is-selected', selectedId === pin.id);
      }
      continue;
    }
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'map-price-pill' + (selectedId === pin.id ? ' is-selected' : '');
    node.textContent = pin.priceLabel || 'Price';
    node.setAttribute('data-price-pill', pin.id);
    node.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      onSelect(pin.id);
    });
    node.addEventListener('mouseenter', () => onSelect(pin.id));
    const marker = new maplibregl.Marker({ element: node, anchor: 'bottom' }).setLngLat([pin.lng, pin.lat]).addTo(map);
    markers.set(pin.id, marker);
  }
  for (const [id, marker] of markers) {
    if (keep.has(id)) continue;
    marker.remove();
    markers.delete(id);
  }
}
