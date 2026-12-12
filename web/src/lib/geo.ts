/** Jarak dua titik (meter) dengan rumus haversine. */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export type GeoCheck = {
  distance: number;
  inside: boolean;
  accuracyOk: boolean;
};

/**
 * Dianggap di dalam area jika (jarak − akurasi GPS) ≤ radius:
 * toleransi otomatis mengikuti seberapa akurat GPS HP saat itu.
 */
export function checkGeofence(
  pos: { lat: number; lng: number; accuracy: number },
  school: { lat: number; lng: number; radius: number; maxAccuracy: number },
): GeoCheck {
  const distance = distanceM(pos.lat, pos.lng, school.lat, school.lng);
  const acc = Math.max(0, pos.accuracy || 0);
  return {
    distance: Math.round(distance),
    inside: distance - Math.min(acc, school.maxAccuracy) <= school.radius,
    accuracyOk: acc <= school.maxAccuracy,
  };
}
