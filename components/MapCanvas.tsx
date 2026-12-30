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
  const clearChromeRef = useRef(false);
  const chromePassesRef = useRef(0);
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
    let shellObserver: ResizeObserver | null = null;
    let userMoved = false;
    let lastPanelHeight = 0;
    let mapWasVisible = false;
    let onShellScroll = () => {};
    clearChromeRef.current = false;
    chromePassesRef.current = 0;
    const resize = () => {
      const fitted = fitSearchMapPanel(ref.current);
      const panel = ref.current && ref.current.closest('.search-map');
      const panelHeight = panel instanceof HTMLElement ? Math.round(panel.getBoundingClientRect().height) : 0;
      const heightChanged = panelHeight > 0 && panelHeight !== lastPanelHeight;
      if (panelHeight > 0) lastPanelHeight = panelHeight;
      if (mapRef.current) mapRef.current.resize();
      if (fitted && heightChanged && mapRef.current && fitPinsOnLoadRef.current && !userMoved) {
        fitPins(mapRef.current, pinsRef.current);
        clearChromeRef.current = true;
        chromePassesRef.current = 0;
      }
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
        if (!saved && fitPinsOnLoadRef.current) {
          fitPins(map, pinsRef.current);
          clearChromeRef.current = true;
          chromePassesRef.current = 0;
        } else if (saved) map.jumpTo({ center: [saved.lng, saved.lat], zoom: saved.zoom });
        map.resize();
        mapRef.current = map;
        if (ref.current) {
          (ref.current as any).__primeMap = map;
          ref.current.setAttribute('data-map-ready', 'true');
          ref.current.setAttribute('data-map-style', styleKind);
        }
        reportMap(map, onBoundsRef.current, onViewportRef.current);
        readyRef.current = true;
        resize();
        const refresh = () => {
          if (cancelled || !map) return;
          syncPriceMarkers(map, maplibregl, markersRef.current, pinsRef.current, selectedRef.current, onSelectRef.current);
          if (clearChromeRef.current && !userMoved && chromePassesRef.current < 3) {
            chromePassesRef.current += 1;
            if (!clearPricePillChrome(map)) clearChromeRef.current = false;
          }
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
      map.on('moveend', (event: any) => {
        if (!map || !readyRef.current) return;
        if (event && event.originalEvent) userMoved = true;
        reportMap(map, onBoundsRef.current, onViewportRef.current);
        onUserMoveRef.current?.();
      });
      if (typeof ResizeObserver !== 'undefined' && ref.current) {
        observer = new ResizeObserver(() => resize());
        observer.observe(ref.current);
      }
      const shell = document.querySelector('.prime-app-shell');
      if (typeof ResizeObserver !== 'undefined' && shell) {
        shellObserver = new ResizeObserver(() => resize());
        shellObserver.observe(shell);
      }
      window.addEventListener('resize', resize);
      const shellScroll = document.querySelector('.prime-app-shell');
      onShellScroll = () => {
        if (cancelled || !mapRef.current || userMoved || !fitPinsOnLoadRef.current) return;
        const panel = ref.current && ref.current.closest('.search-map');
        if (!panel) return;
        const visible = mapPanelInView(panel);
        if (visible && !mapWasVisible) {
          fitPins(mapRef.current, pinsRef.current);
          clearChromeRef.current = true;
          chromePassesRef.current = 0;
          reportMap(mapRef.current, onBoundsRef.current, onViewportRef.current);
        }
        mapWasVisible = visible;
      };
      if (shellScroll) shellScroll.addEventListener('scroll', onShellScroll, { passive: true });
      resize();
      onShellScroll();
    })();
    return () => {
      cancelled = true;
      readyRef.current = false;
      window.removeEventListener('resize', resize);
      const shellScroll = document.querySelector('.prime-app-shell');
      if (shellScroll) shellScroll.removeEventListener('scroll', onShellScroll);
      if (observer) observer.disconnect();
      if (shellObserver) shellObserver.disconnect();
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
    clearChromeRef.current = true;
    chromePassesRef.current = 0;
    clearPricePillChrome(mapRef.current);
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
  map.fitBounds([[west, south], [east, north]], {
    padding: { top: 56, bottom: 52, left: 48, right: 120 },
    maxZoom: 13,
    animate: false,
  });
}

function mapPanelInView(panel: Element) {
  const mapBox = panel.getBoundingClientRect();
  const shell = document.querySelector('.prime-app-shell');
  const limit = shell instanceof HTMLElement ? visibleMapLimit(shell) : window.innerHeight;
  return mapBox.bottom > 48 && mapBox.top < limit - 24;
}

function clearPricePillChrome(map: any) {
  const canvas = map && map.getCanvas && map.getCanvas();
  const panel = canvas && (canvas.closest('.search-map') || canvas.parentElement);
  if (!canvas || !panel) return false;
  if (!mapPanelInView(panel)) return false;
  if (!panel.querySelector('.map-price-pill')) return true;
  const mapBox = canvas.getBoundingClientRect();
  const shell = document.querySelector('.prime-app-shell');
  const visibleBottom = shell instanceof HTMLElement ? Math.min(mapBox.bottom, visibleMapLimit(shell)) : mapBox.bottom;
  const zoom = panel.querySelector('.maplibregl-ctrl-top-right');
  const zoomBox = zoom instanceof HTMLElement ? zoom.getBoundingClientRect() : null;
  let dx = 0;
  let dy = 0;
  for (const pill of panel.querySelectorAll('.map-price-pill')) {
    const rect = pill.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    if (rect.bottom < mapBox.top || rect.top > mapBox.bottom || rect.right < mapBox.left || rect.left > mapBox.right) continue;
    if (zoomBox && rect.left < zoomBox.right + 8 && rect.right > zoomBox.left - 8 && rect.top < zoomBox.bottom + 8 && rect.bottom > zoomBox.top - 8) {
      dx = Math.max(dx, rect.right - (zoomBox.left - 10));
    }
    if (rect.right > mapBox.right - 10) dx = Math.max(dx, rect.right - (mapBox.right - 10));
    if (rect.left < mapBox.left + 10) dx = Math.min(dx, rect.left - (mapBox.left + 10));
    if (rect.top < mapBox.top + 10) dy = Math.min(dy, rect.top - (mapBox.top + 10));
    if (rect.bottom > visibleBottom - 10) dy = Math.max(dy, rect.bottom - (visibleBottom - 10));
  }
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
  map.panBy([dx, dy], { animate: false });
  return true;
}

function visibleMapLimit(shell: HTMLElement) {
  const shellBox = shell.getBoundingClientRect();
  const shellStyle = getComputedStyle(shell);
  const shellScrolls = /(auto|scroll)/.test(shellStyle.overflowY) && shell.clientHeight > 0 && shell.clientHeight < shell.scrollHeight;
  let limit = shellScrolls ? Math.min(shellBox.bottom, shellBox.top + shell.clientHeight) : window.innerHeight;
  for (const selector of ['.consent-banner', '.proto-mobile-bar', '.listing-mobile-bar', '.context-bar']) {
    const node = document.querySelector(selector);
    if (!(node instanceof HTMLElement)) continue;
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
    const rect = node.getBoundingClientRect();
    if (rect.height > 1 && rect.top > window.innerHeight * 0.45) limit = Math.min(limit, rect.top);
  }
  return limit;
}

function fitSearchMapPanel(canvas: HTMLElement | null) {
  if (!canvas || window.innerWidth > 1099) return false;
  const panel = canvas.closest('.search-map');
  if (!(panel instanceof HTMLElement)) return false;
  if (!panel.closest('.listings-browser.is-map, .area-board, .search-split.is-map')) return false;
  if (panel.getClientRects().length === 0) return false;
  const shell = document.querySelector('.prime-app-shell');
  if (!(shell instanceof HTMLElement)) return false;
  const limit = visibleMapLimit(shell);
  const top = panel.getBoundingClientRect().top;
  if (top >= limit - 24) return false;
  const floor = window.innerWidth <= 390 ? 480 : 240;
  const cap = Math.max(floor, Math.floor(window.innerHeight - 120));
  const room = Math.floor(limit - top);
  const available = Math.floor(limit - top - 8);
  const next = window.innerWidth <= 390
    ? Math.max(1, Math.min(cap, room >= floor ? Math.max(available, floor) : available))
    : Math.min(cap, Math.max(floor, available));
  panel.style.height = next + 'px';
  panel.style.maxHeight = next + 'px';
  panel.style.minHeight = '0px';
  canvas.style.height = '100%';
  canvas.style.minHeight = '0px';
  canvas.style.maxHeight = '100%';
  return true;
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
