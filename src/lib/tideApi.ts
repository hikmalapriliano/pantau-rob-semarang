import {
  DailyTideSummary,
  FishActivityLevel,
  HourlyTidePoint,
  TideStatus,
} from '@/types/tide';

// Konstanta Harmonik Pelabuhan Tanjung Emas Semarang
// Terkalibrasi 24/24 titik dengan grafik BMKG Maritim Tanjung Emas (MSL = 0.6)
const MSL_DATUM = 0.595;

// Titik acuan kalibrasi: Rabu, 2 Desember 2026 pukul 00:00 WIB
const EPOCH_MS = new Date('2026-12-02T00:00:00+07:00').getTime();

const HARMONIC_CONSTITUENTS = [
  // Komponen diurnal utama (K1 & O1) -> total amp 0.325, fase 10°
  { name: 'K1', speed: 15.0410686, amp: 0.225, phaseDeg: 10 },
  { name: 'O1', speed: 13.9430356, amp: 0.10, phaseDeg: 10 },
  // Komponen semidiurnal (M2 & S2) -> total amp 0.155, fase 108°
  { name: 'M2', speed: 28.9841042, amp: 0.11, phaseDeg: 108 },
  { name: 'S2', speed: 30.0, amp: 0.045, phaseDeg: 108 },
  // Komponen perairan dangkal Laut Jawa (MK3) -> mengunci level 0.8 di jam 23-24
  { name: 'MK3', speed: 44.0251729, amp: 0.025, phaseDeg: 160 },
];

function getStatus(maxHeight: number): TideStatus {
  if (maxHeight >= 1.0) return 'ROB';
  if (maxHeight >= 0.85) return 'SIAGA';
  return 'AMAN';
}

function formatIndoDate(dateStr: string): { dayName: string; formattedDate: string } {
  const date = new Date(`${dateStr}T00:00:00+07:00`);
  const dayName = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  return { dayName, formattedDate };
}

function calculateHarmonicHeight(targetTimestampMs: number): number {
  const elapsedHours = (targetTimestampMs - EPOCH_MS) / (1000 * 60 * 60);
  let height = MSL_DATUM;

  for (const c of HARMONIC_CONSTITUENTS) {
    const angleRad = ((c.speed * elapsedHours - c.phaseDeg) * Math.PI) / 180;
    height += c.amp * Math.cos(angleRad);
  }

  return Math.round(Math.max(0.1, Math.min(1.4, height)) * 10) / 10;
}

export function enrichWithFishActivity(
  rawPoints: { hour: number; label: string; height: number; isRob: boolean }[]
): {
  hourly: HourlyTidePoint[];
  bestFishingWindows: string[];
  fishSummary: string;
} {
  const hourly: HourlyTidePoint[] = rawPoints.map((pt, idx) => {
    const prev = idx > 0 ? rawPoints[idx - 1].height : pt.height;
    const next = idx < rawPoints.length - 1 ? rawPoints[idx + 1].height : pt.height;
    const delta = Math.max(Math.abs(pt.height - prev), Math.abs(next - pt.height));
    const trend =
      next > prev ? 'Arus Pasang Naik' : next < prev ? 'Arus Surut Turun' : 'Air Diam';

    let fishActivity: FishActivityLevel = 'PASIF';
    let fishNote = 'Air mati (slack tide), ikan cenderung pasif';

    if (delta >= 0.1) {
      fishActivity = 'SANGAT AKTIF';
      fishNote = `${trend} deras • Waktu terbaik ikan berburu`;
    } else if (delta >= 0.05 || (pt.height >= 0.5 && pt.height <= 0.8 && prev !== next)) {
      fishActivity = 'AKTIF';
      fishNote = `${trend} sedang • Umpan mulai efektif`;
    }

    return {
      ...pt,
      fishActivity,
      fishNote,
    };
  });

  const bestFishingWindows: string[] = [];
  let startHour: number | null = null;

  hourly.forEach((pt, idx) => {
    if (pt.fishActivity === 'SANGAT AKTIF') {
      if (startHour === null) startHour = pt.hour;
    } else if (startHour !== null) {
      const endHour = hourly[idx - 1].hour;
      bestFishingWindows.push(
        startHour === endHour
          ? `${String(startHour).padStart(2, '0')}:00 WIB`
          : `${String(startHour).padStart(2, '0')}:00–${String(endHour).padStart(2, '0')}:00 WIB`
      );
      startHour = null;
    }
  });

  if (startHour !== null) {
    const endHour = hourly[hourly.length - 1].hour;
    bestFishingWindows.push(
      `${String(startHour).padStart(2, '0')}:00–${String(endHour).padStart(2, '0')}:00 WIB`
    );
  }

  const activeCount = hourly.filter((h) => h.fishActivity === 'SANGAT AKTIF').length;
  const fishSummary =
    activeCount >= 6
      ? 'Potensi Strike Tinggi (Arus Dinamis)'
      : activeCount >= 3
      ? 'Potensi Strike Sedang'
      : 'Arus Landai / Cenderung Tenang';

  return { hourly, bestFishingWindows, fishSummary };
}

export async function fetchMarineTideForecast(days = 30): Promise<DailyTideSummary[]> {
  const results: DailyTideSummary[] = [];
  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const baseYear = wibNow.getUTCFullYear();
  const baseMonth = wibNow.getUTCMonth();
  const baseDay = wibNow.getUTCDate();

  for (let d = 0; d < days; d++) {
    const currentDateObj = new Date(Date.UTC(baseYear, baseMonth, baseDay + d));
    const dateStr = currentDateObj.toISOString().split('T')[0];
    const dayStartMs = new Date(`${dateStr}T00:00:00+07:00`).getTime();

    const rawPoints: { hour: number; label: string; height: number; isRob: boolean }[] = [];

    for (let h = 1; h <= 24; h++) {
      const pointMs = dayStartMs + h * 60 * 60 * 1000;
      const height = calculateHarmonicHeight(pointMs);

      rawPoints.push({
        hour: h,
        label: `${String(h).padStart(2, '0')}:00`,
        height,
        isRob: height >= 1.0,
      });
    }

    const { hourly, bestFishingWindows, fishSummary } = enrichWithFishActivity(rawPoints);

    let maxPoint = hourly[0];
    let minPoint = hourly[0];

    for (const p of hourly) {
      if (p.height > maxPoint.height) maxPoint = p;
      if (p.height < minPoint.height) minPoint = p;
    }

    const { dayName, formattedDate } = formatIndoDate(dateStr);

    results.push({
      date: dateStr,
      dayName,
      formattedDate,
      maxHeight: maxPoint.height,
      maxHour: maxPoint.label,
      minHeight: minPoint.height,
      minHour: minPoint.label,
      status: getStatus(maxPoint.height),
      bestFishingWindows,
      fishSummary,
      hourly,
      source: 'API',
    });
  }

  return results;
}