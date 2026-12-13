export const DEFAULT_OFFICE_RADIUS_METERS = 75;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/** Mengecek apakah kantor sudah memiliki koordinat dan radius GPS aktif. */
export function hasOfficeGeofence(office) {
  if (!office) return false;
  const lat = Number(office.latitude);
  const lng = Number(office.longitude);
  const radius = Number(office.radiusMeters);
  return (
    office.latitude !== null &&
    office.latitude !== undefined &&
    office.latitude !== '' &&
    office.longitude !== null &&
    office.longitude !== undefined &&
    office.longitude !== '' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Number.isFinite(radius) &&
    radius > 0
  );
}

/** Menghitung jarak (meter) antara dua koordinat GPS menggunakan rumus Haversine. */
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const earthRadiusMeters = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusMeters * c;
}

/** Memformat jarak meter agar mudah dibaca user di UI. */
export function formatDistanceMeters(meters) {
  const val = Number(meters);
  if (!Number.isFinite(val)) return '-';
  if (val < 1000) return `${Math.round(val)} m`;
  return `${(val / 1000).toFixed(2).replace('.', ',')} km`;
}

/** Meminta posisi GPS perangkat saat ini lewat browser Geolocation API. */
export function requestCurrentPosition({ timeout = 12000 } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Browser atau perangkat ini tidak mendukung pembacaan lokasi GPS.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      (err) => {
        if (err?.code === 1) {
          reject(
            new Error(
              'Izin akses lokasi ditolak. Aktifkan izin Lokasi/GPS di browser lalu tekan "Perbarui Lokasi".'
            )
          );
          return;
        }
        if (err?.code === 2) {
          reject(
            new Error(
              'Sinyal GPS tidak tersedia. Pastikan GPS perangkat aktif lalu coba lagi.'
            )
          );
          return;
        }
        if (err?.code === 3) {
          reject(
            new Error(
              'Waktu tunggu pembacaan lokasi GPS habis. Coba bergerak ke area lebih terbuka lalu tekan "Perbarui Lokasi".'
            )
          );
          return;
        }
        reject(new Error('Gagal membaca lokasi GPS perangkat.'));
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout,
      }
    );
  });
}

/** Mengevaluasi apakah koordinat user masuk dalam radius GPS kantor. */
export function evaluateOfficeGeofence(office, coords) {
  if (!hasOfficeGeofence(office)) {
    return {
      required: false,
      allowed: true,
      distanceMeters: null,
      radiusMeters: null,
      accuracyMeters: coords?.accuracy ?? null,
      message: '',
    };
  }

  const radiusMeters = Number(office.radiusMeters);
  if (
    !coords ||
    !Number.isFinite(Number(coords.latitude)) ||
    !Number.isFinite(Number(coords.longitude))
  ) {
    return {
      required: true,
      allowed: false,
      distanceMeters: null,
      radiusMeters,
      accuracyMeters: null,
      message: `Lokasi GPS perangkat diperlukan untuk absen di ${office.name}.`,
    };
  }

  const distanceMeters = calculateDistanceMeters(
    Number(coords.latitude),
    Number(coords.longitude),
    Number(office.latitude),
    Number(office.longitude)
  );
  const allowed = distanceMeters <= radiusMeters;
  const accuracyMeters = Number.isFinite(Number(coords.accuracy))
    ? Math.round(Number(coords.accuracy))
    : null;

  return {
    required: true,
    allowed,
    distanceMeters,
    radiusMeters,
    accuracyMeters,
    message: allowed
      ? `Berada di dalam area ${office.name} (±${formatDistanceMeters(distanceMeters)} dari titik kantor, batas ${radiusMeters} m).`
      : `Anda berada di luar radius ${office.name}. Jarak Anda sekitar ${formatDistanceMeters(distanceMeters)}, sedangkan batas maksimal adalah ${radiusMeters} m.`,
  };
}
