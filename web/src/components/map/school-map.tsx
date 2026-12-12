"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";

export type MapProps = {
  school: { lat: number; lng: number; radius: number };
  me?: { lat: number; lng: number; accuracy: number } | null;
  height?: number;
  /** Mode pilih titik (admin): klik peta untuk memindah titik sekolah. */
  onPick?: (lat: number, lng: number) => void;
};

const dot = (color: string) =>
  L.divIcon({
    className: "",
    html: `<span style="display:block;width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

/** Peta OpenStreetMap ringan (Leaflet). Dimuat hanya saat dibutuhkan. */
export default function SchoolMap({ school, me, height = 220, onPick }: MapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef<L.LayerGroup | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  useEffect(() => {
    if (!el.current || map.current) return;
    const brand = getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() || "#01AF67";
    const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView([school.lat, school.lng], 17);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(m);
    layers.current = L.layerGroup().addTo(m);
    m.on("click", (e) => pickRef.current?.(+e.latlng.lat.toFixed(7), +e.latlng.lng.toFixed(7)));
    map.current = m;
    (m as unknown as { _brand: string })._brand = brand;
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    const g = layers.current;
    if (!m || !g) return;
    const brand = (m as unknown as { _brand: string })._brand;
    g.clearLayers();
    L.circle([school.lat, school.lng], { radius: school.radius, color: brand, weight: 2, fillOpacity: 0.12 }).addTo(g);
    L.marker([school.lat, school.lng], { icon: dot(brand) }).bindTooltip("Sekolah").addTo(g);
    if (me) {
      L.circle([me.lat, me.lng], { radius: me.accuracy, color: "#2563eb", weight: 1, fillOpacity: 0.08 }).addTo(g);
      L.marker([me.lat, me.lng], { icon: dot("#2563eb") }).bindTooltip("Posisi kamu").addTo(g);
      m.fitBounds(L.latLngBounds([[school.lat, school.lng], [me.lat, me.lng]]).pad(0.35), { maxZoom: 18 });
    } else if (onPick) {
      m.setView([school.lat, school.lng], m.getZoom());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [school.lat, school.lng, school.radius, me?.lat, me?.lng, me?.accuracy]);

  return <div ref={el} style={{ height }} className="w-full overflow-hidden rounded-2xl bg-brand-50" role="img" aria-label="Peta lokasi sekolah" />;
}
