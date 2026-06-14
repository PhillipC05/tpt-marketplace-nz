"use client";

import { useEffect, useRef } from "react";

// NZ region centroids [lat, lng]
const REGION_CENTROIDS: Record<string, [number, number]> = {
  "Northland":           [-35.74, 174.32],
  "Auckland":            [-36.86, 174.76],
  "Waikato":             [-37.78, 175.28],
  "Bay of Plenty":       [-37.93, 176.83],
  "Gisborne":            [-38.66, 178.02],
  "Hawke's Bay":         [-39.49, 176.91],
  "Taranaki":            [-39.36, 174.44],
  "Manawatu-Whanganui":  [-40.35, 175.61],
  "Wellington":          [-41.29, 174.78],
  "Tasman":              [-41.26, 172.87],
  "Nelson":              [-41.27, 173.28],
  "Marlborough":         [-41.51, 173.96],
  "West Coast":          [-42.45, 171.21],
  "Canterbury":          [-43.53, 172.01],
  "Otago":               [-45.18, 170.50],
  "Southland":           [-46.09, 168.36],
};

interface Props {
  regionCounts: Record<string, number>;
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
}

export default function NzMap({ regionCounts, selectedRegion, onSelectRegion }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !mapRef.current) return;
    if (mapInstanceRef.current) return; // already initialised

    // Leaflet must be loaded on client only
    import("leaflet").then((L) => {
      // Fix default marker icon path (webpack copies assets differently)
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current!, {
        center: [-41.5, 174.0],
        zoom: 5,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);

      // Add a marker per region
      Object.entries(REGION_CENTROIDS).forEach(([region, latlng]) => {
        const count = regionCounts[region] || 0;
        const isSelected = region === selectedRegion;

        const icon = L.divIcon({
          html: `<div style="
            background:${isSelected ? "#22543d" : count > 0 ? "#38a169" : "#a0aec0"};
            color:white;
            border-radius:50%;
            width:32px;height:32px;
            display:flex;align-items:center;justify-content:center;
            font-size:11px;font-weight:bold;
            border:2px solid white;
            box-shadow:0 2px 6px rgba(0,0,0,0.3);
            cursor:pointer;
          ">${count || ""}</div>`,
          className: "",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const marker = L.marker(latlng, { icon })
          .addTo(map)
          .bindTooltip(region + (count > 0 ? ` (${count})` : ""), { permanent: false });

        marker.on("click", () => onSelectRegion(region === selectedRegion ? "" : region));
      });

      mapInstanceRef.current = map;
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally run once on mount; markers update via separate effect

  // Refresh markers when data changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    // Remove old markers and re-add
    map.eachLayer((layer: any) => {
      if (layer.options?.icon) map.removeLayer(layer);
    });

    import("leaflet").then((L) => {
      Object.entries(REGION_CENTROIDS).forEach(([region, latlng]) => {
        const count = regionCounts[region] || 0;
        const isSelected = region === selectedRegion;

        const icon = L.divIcon({
          html: `<div style="
            background:${isSelected ? "#22543d" : count > 0 ? "#38a169" : "#a0aec0"};
            color:white;
            border-radius:50%;
            width:32px;height:32px;
            display:flex;align-items:center;justify-content:center;
            font-size:11px;font-weight:bold;
            border:2px solid white;
            box-shadow:0 2px 6px rgba(0,0,0,0.3);
            cursor:pointer;
          ">${count || ""}</div>`,
          className: "",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const marker = L.marker(latlng, { icon })
          .addTo(map)
          .bindTooltip(region + (count > 0 ? ` (${count})` : ""), { permanent: false });

        marker.on("click", () => onSelectRegion(region === selectedRegion ? "" : region));
      });
    });
  }, [regionCounts, selectedRegion, onSelectRegion]);

  return (
    <>
      {/* Leaflet CSS — loaded once per page */}
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div
        ref={mapRef}
        style={{ height: "360px", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}
      />
    </>
  );
}
