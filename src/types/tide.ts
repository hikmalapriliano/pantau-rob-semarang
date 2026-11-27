export type TideStatus = 'AMAN' | 'SIAGA' | 'ROB';
export type FishActivityLevel = 'SANGAT AKTIF' | 'AKTIF' | 'PASIF';

export interface HourlyTidePoint {
  hour: number; // 1 - 24 (WIB)
  label: string; // "01:00" - "24:00"
  height: number; // Angka skala MSL (misal: 1, 0.9, 0.6, 0.3)
  isRob: boolean; // true jika >= 1.0
  fishActivity: FishActivityLevel;
  fishNote: string;
}

export interface DailyTideSummary {
  date: string; // YYYY-MM-DD
  dayName: string;
  formattedDate: string;
  maxHeight: number;
  maxHour: string;
  minHeight: number;
  minHour: string;
  status: TideStatus;
  bestFishingWindows: string[]; // Contoh: ["03:00 - 06:00", "17:00 - 21:00"]
  fishSummary: string;
  hourly: HourlyTidePoint[];
  source: 'API' | 'IMPORT';
}