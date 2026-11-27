import {
  DailyTideSummary,
  FishActivityLevel,
  HourlyTidePoint,
  TideStatus,
} from '@/types/tide';

const MONTHS_MAP: Record<string, string> = {
  january: '01',
  januari: '01',
  jan: '01',
  february: '02',
  februari: '02',
  feb: '02',
  march: '03',
  maret: '03',
  mar: '03',
  april: '04',
  apr: '04',
  may: '05',
  mei: '05',
  june: '06',
  juni: '06',
  jun: '06',
  july: '07',
  juli: '07',
  jul: '07',
  august: '08',
  agustus: '08',
  aug: '08',
  agu: '08',
  september: '09',
  sep: '09',
  october: '10',
  oktober: '10',
  oct: '10',
  okt: '10',
  november: '11',
  nov: '11',
  december: '12',
  desember: '12',
  dec: '12',
  des: '12',
};

const WEEKDAY_REGEX =
  /\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)\s+(\d{1,2})\b/i;

function getStatus(maxHeight: number): TideStatus {
  if (maxHeight >= 1.0) return 'ROB';
  if (maxHeight >= 0.85) return 'SIAGA';
  return 'AMAN';
}

function formatIndoDate(dateStr: string): { dayName: string; formattedDate: string } {
  const date = new Date(`${dateStr}T00:00:00+07:00`);
  if (isNaN(date.getTime())) {
    return { dayName: 'Hari', formattedDate: dateStr };
  }
  const dayName = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  return { dayName, formattedDate };
}

function parseTimeToHourFloat(timeStr: string): number {
  const clean = timeStr.trim().toUpperCase();
  const isPM = clean.includes('PM');
  const isAM = clean.includes('AM');
  const numericPart = clean.replace(/[APM\s]/g, '');
  const [hStr, mStr = '0'] = numericPart.split(':');
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10) || 0;

  if (isPM && h < 12) h += 12;
  if (isAM && h === 12) h = 0;

  return h + m / 60;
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

function interpolateExtremaTo24Hours(
  events: { hourFloat: number; height: number }[]
): { hour: number; label: string; height: number; isRob: boolean }[] {
  const sorted = [...events].sort((a, b) => a.hourFloat - b.hourFloat);
  const points = [];

  for (let h = 1; h <= 24; h++) {
    let val = sorted[0].height;

    if (sorted.length === 1) {
      // Bentuk gelombang pasang-surut alami berpusat di MSL 0.6 jika hanya ada 1 titik input
      const e0 = sorted[0];
      const phase = ((h - e0.hourFloat) / 24) * 2 * Math.PI;
      val = 0.6 + (e0.height - 0.6) * Math.cos(phase);
    } else if (h <= sorted[0].hourFloat) {
      const e0 = sorted[0];
      const e1 = sorted[1];
      const halfPeriod = Math.max(4, Math.abs(e1.hourFloat - e0.hourFloat));
      const phase = ((h - e0.hourFloat) / halfPeriod) * Math.PI;
      const mid = (e0.height + e1.height) / 2;
      const amp = (e0.height - e1.height) / 2;
      val = mid + amp * Math.cos(phase);
    } else if (h >= sorted[sorted.length - 1].hourFloat) {
      const ePrev = sorted[sorted.length - 2];
      const eLast = sorted[sorted.length - 1];
      const halfPeriod = Math.max(4, Math.abs(eLast.hourFloat - ePrev.hourFloat));
      const phase = ((h - eLast.hourFloat) / halfPeriod) * Math.PI;
      const mid = (eLast.height + ePrev.height) / 2;
      const amp = (eLast.height - ePrev.height) / 2;
      val = mid + amp * Math.cos(phase);
    } else {
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (h >= a.hourFloat && h <= b.hourFloat) {
          const span = Math.max(0.5, b.hourFloat - a.hourFloat);
          const ratio = (h - a.hourFloat) / span;
          const cosWeight = (1 - Math.cos(ratio * Math.PI)) / 2;
          val = a.height + (b.height - a.height) * cosWeight;
          break;
        }
      }
    }

    const rounded = Math.round(Math.max(0.1, Math.min(1.4, val)) * 10) / 10;
    points.push({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      height: rounded,
      isRob: rounded >= 1.0,
    });
  }

  for (const ev of sorted) {
    const idx = Math.min(23, Math.max(0, Math.round(ev.hourFloat) - 1));
    const exactRounded = Math.round(Math.max(0.1, Math.min(1.4, ev.height)) * 10) / 10;
    points[idx].height = exactRounded;
    points[idx].isRob = exactRounded >= 1.0;
  }

  return points;
}

function extractDateFromLine(
  line: string,
  contextYear: number,
  lastMonthNum: number,
  lastDayNum: number
): { dateStr: string; year: number; monthNum: number; dayNum: number } | null {
  const iso = line.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    return {
      dateStr: `${iso[1]}-${iso[2]}-${iso[3]}`,
      year: parseInt(iso[1], 10),
      monthNum: parseInt(iso[2], 10),
      dayNum: parseInt(iso[3], 10),
    };
  }

  const textDate = line.match(
    /\b(\d{1,2})\s+(January|Januari|Jan|February|Februari|Feb|March|Maret|Mar|April|Apr|May|Mei|June|Juni|Jun|July|Juli|Jul|August|Agustus|Aug|Agu|September|Sep|October|Oktober|Oct|Okt|November|Nov|December|Desember|Dec|Des)(?:\s+(\d{4}))?\b/i
  );

  if (textDate) {
    const dayNum = parseInt(textDate[1], 10);
    const day = String(dayNum).padStart(2, '0');
    const monthStr = MONTHS_MAP[textDate[2].toLowerCase()];
    if (!monthStr) return null;

    const monthNum = parseInt(monthStr, 10);
    let year = textDate[3] ? parseInt(textDate[3], 10) : contextYear;

    if (!textDate[3] && lastMonthNum === 12 && monthNum === 1) {
      year += 1;
    }

    return {
      dateStr: `${year}-${monthStr}-${day}`,
      year,
      monthNum,
      dayNum,
    };
  }

  const weekdayOnly = line.match(WEEKDAY_REGEX);
  if (weekdayOnly) {
    const dayNum = parseInt(weekdayOnly[1], 10);
    if (dayNum >= 1 && dayNum <= 31) {
      let monthNum = lastMonthNum;
      let year = contextYear;

      if (dayNum < lastDayNum && lastDayNum - dayNum >= 15) {
        monthNum += 1;
        if (monthNum > 12) {
          monthNum = 1;
          year += 1;
        }
      }

      const monthStr = String(monthNum).padStart(2, '0');
      const dayStr = String(dayNum).padStart(2, '0');

      return {
        dateStr: `${year}-${monthStr}-${dayStr}`,
        year,
        monthNum,
        dayNum,
      };
    }
  }

  return null;
}

export function parseSmartTideText(
  rawText: string,
  autoCalibrateDatum = true
): DailyTideSummary[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const groupedEvents: Record<string, { hourFloat: number; height: number }[]> = {};
  let currentDate: string | null = null;
  const now = new Date();
  let contextYear = now.getFullYear();
  let lastMonthNum = now.getMonth() + 1;
  let lastDayNum = now.getDate();

  for (const line of lines) {
    if (/sunrise|sunset|moonrise|moonset|swell|wave|wind|period/i.test(line)) continue;

    const extracted = extractDateFromLine(line, contextYear, lastMonthNum, lastDayNum);
    if (extracted) {
      currentDate = extracted.dateStr;
      contextYear = extracted.year;
      lastMonthNum = extracted.monthNum;
      lastDayNum = extracted.dayNum;
      if (!groupedEvents[currentDate]) {
        groupedEvents[currentDate] = [];
      }
    }

    if (!currentDate) continue;

    const cleanLine = line.replace(currentDate, '');
    const timeMatches = cleanLine.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM)?\b/gi) || [];

    const meterMatches = [...cleanLine.matchAll(/(?<![:\d])(-?\d+\.\d+)\s*m\b/gi)].map(
      (m) => m[1]
    );

    const fallbackMatches =
      meterMatches.length === 0 && !/\bft\b/i.test(cleanLine)
        ? cleanLine.match(/(?<![:\d])-?\d+\.\d+(?=\s*,|\s*$)/gi) || []
        : [];

    const rawHeightStrings = meterMatches.length > 0 ? meterMatches : fallbackMatches;

    const validHeights = rawHeightStrings
      .map((v) => parseFloat(v))
      .filter((n) => !isNaN(n) && n >= -0.8 && n <= 1.4);

    if (timeMatches.length > 0 && validHeights.length > 0) {
      const pairCount = Math.min(timeMatches.length, validHeights.length);
      for (let i = 0; i < pairCount; i++) {
        groupedEvents[currentDate].push({
          hourFloat: parseTimeToHourFloat(timeMatches[i]),
          height: validHeights[i],
        });
      }
    }
  }

  const allRawHeights = Object.values(groupedEvents)
    .flat()
    .map((e) => e.height);

  let datumOffset = 0;
  if (autoCalibrateDatum && allRawHeights.length > 0) {
    const minVal = Math.min(...allRawHeights);
    const maxVal = Math.max(...allRawHeights);
    if (minVal < 0) {
      datumOffset = 0.6;
    } else if (maxVal <= 0.85) {
      datumOffset = 0.2;
    }
  }

  const results: DailyTideSummary[] = [];

  for (const [date, events] of Object.entries(groupedEvents)) {
    if (events.length === 0) continue;

    const calibratedEvents = events.map((e) => ({
      hourFloat: e.hourFloat,
      height: e.height + datumOffset,
    }));

    const rawHourly = interpolateExtremaTo24Hours(calibratedEvents);
    const { hourly, bestFishingWindows, fishSummary } = enrichWithFishActivity(rawHourly);

    let maxPoint = hourly[0];
    let minPoint = hourly[0];

    for (const p of hourly) {
      if (p.height > maxPoint.height) maxPoint = p;
      if (p.height < minPoint.height) minPoint = p;
    }

    const { dayName, formattedDate } = formatIndoDate(date);

    results.push({
      date,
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
      source: 'IMPORT',
    });
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}

export const parseBulkTideTable = parseSmartTideText;